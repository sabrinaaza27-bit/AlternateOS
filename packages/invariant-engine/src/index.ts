import type { BrowserRule, BrowserState } from '../../shared-types/src/product.ts';
import { createHash } from 'node:crypto';
import type { CrossFieldInvariant, DomInvariant, Invariant, InvariantResult, NetworkEvent, NetworkInvariant, Snapshot } from '../../shared-types/src/index.ts';

export interface DomObservation {
  selector: string;
  present: boolean;
  visible?: boolean;
  text?: string;
}

/**
 * Evaluate a list of invariant rules against an optional observed snapshot.
 * Missing snapshot => UNKNOWN.  Type mismatch => ERROR.  Violation => FAIL.
 * exists: passes when the field is present regardless of value.
 */
export function evaluate(invariants: Invariant[], snapshot?: Snapshot): InvariantResult[] {
  return invariants.map(rule => {
    const observed = snapshot?.[rule.path];
    const base = { id: rule.id, name: rule.name, expected: rule.expected, observed, severity: rule.severity };

    if (observed === undefined) return { ...base, status: 'UNKNOWN' };
    if (rule.operator === 'exists') return { ...base, status: 'PASS' };
    if (rule.expected === undefined) return { ...base, status: 'ERROR' };

    let pass: boolean;
    if (rule.operator === 'eq') {
      pass = observed === rule.expected;
    } else if (rule.operator === 'ne') {
      pass = observed !== rule.expected;
    } else {
      if (typeof observed !== 'number' || typeof rule.expected !== 'number') {
        return { ...base, status: 'ERROR' };
      }
      switch (rule.operator) {
        case 'lt':  pass = observed <  rule.expected; break;
        case 'lte': pass = observed <= rule.expected; break;
        case 'gt':  pass = observed >  rule.expected; break;
        case 'gte': pass = observed >= rule.expected; break;
        default:    return { ...base, status: 'ERROR' };
      }
    }
    return { ...base, status: pass ? 'PASS' : 'FAIL' };
  });
}

/** Returns a short hash of the sorted IDs of all FAIL results, or null when none failed. */
export function signature(results: InvariantResult[], context?: string): string | null {
  const failures = results.filter(r => r.status === 'FAIL').map(r => r.id).sort();
  return failures.length
    ? createHash('sha256').update(context ? `${context}|${failures.join('|')}` : failures.join('|')).digest('hex').slice(0, 12)
    : null;
}

/**
 * Evaluate DOM invariants against an array of observed DOM states.
 * No matching observation => UNKNOWN.
 */
export function evaluateDom(rules: DomInvariant[], domObservations: DomObservation[]): InvariantResult[] {
  return rules.map(rule => {
    const base = { id: rule.id, name: rule.name, severity: rule.severity };
    const obs = domObservations.find(o => o.selector === rule.selector);
    if (obs === undefined) return { ...base, status: 'UNKNOWN' };
    let pass: boolean;
    switch (rule.domOperator) {
      case 'present':       pass = obs.present === true; break;
      case 'absent':        pass = obs.present === false; break;
      case 'visible':       pass = obs.visible === true; break;
      case 'text-contains': pass = obs.text?.includes(rule.expected ?? '') ?? false; break;
      case 'text-equals':   pass = obs.text === rule.expected; break;
      default:              return { ...base, status: 'ERROR' };
    }
    return { ...base, status: pass ? 'PASS' : 'FAIL' };
  });
}

/**
 * Evaluate network invariants against an array of observed network events.
 * Empty pathPattern matches all events.
 */
export function evaluateNetwork(rules: NetworkInvariant[], events: NetworkEvent[]): InvariantResult[] {
  return rules.map(rule => {
    const base = { id: rule.id, name: rule.name, severity: rule.severity };
    const matched = rule.pathPattern === ''
      ? events
      : events.filter(e => e.path.includes(rule.pathPattern));
    switch (rule.networkOperator) {
      case 'no-errors':
        return { ...base, status: matched.some(e => e.status === null) ? 'FAIL' : 'PASS' };
      case 'request-count-eq':
      case 'request-count-lte':
      case 'request-count-gte': {
        if (rule.expected === undefined) return { ...base, status: 'ERROR' };
        const count = matched.length;
        let pass: boolean;
        if (rule.networkOperator === 'request-count-eq')  pass = count === rule.expected;
        else if (rule.networkOperator === 'request-count-lte') pass = count <= rule.expected;
        else pass = count >= rule.expected;
        return { ...base, status: pass ? 'PASS' : 'FAIL' };
      }
      case 'any-status-eq': {
        if (rule.expected === undefined) return { ...base, status: 'ERROR' };
        return { ...base, status: matched.some(e => e.status === rule.expected) ? 'PASS' : 'FAIL' };
      }
      default:
        return { ...base, status: 'ERROR' };
    }
  });
}

/**
 * Evaluate cross-field invariants against an optional snapshot.
 * Missing snapshot or field => UNKNOWN.  Non-numeric fields => ERROR.
 */
export function evaluateCrossField(rules: CrossFieldInvariant[], snapshot?: Snapshot): InvariantResult[] {
  return rules.map(rule => {
    const base = { id: rule.id, name: rule.name, severity: rule.severity };
    if (snapshot === undefined) return { ...base, status: 'UNKNOWN' };
    const left = snapshot[rule.leftPath];
    const right = snapshot[rule.rightPath];
    if (left === undefined || right === undefined) return { ...base, status: 'UNKNOWN' };
    if (typeof left !== 'number' || typeof right !== 'number') return { ...base, status: 'ERROR' };
    const effectiveRight = right * (rule.multiplier ?? 1);
    let pass: boolean;
    switch (rule.crossOperator) {
      case 'eq':  pass = left === effectiveRight; break;
      case 'ne':  pass = left !== effectiveRight; break;
      case 'lt':  pass = left <  effectiveRight; break;
      case 'lte': pass = left <= effectiveRight; break;
      case 'gt':  pass = left >  effectiveRight; break;
      case 'gte': pass = left >= effectiveRight; break;
      default:    return { ...base, status: 'ERROR' };
    }
    return { ...base, status: pass ? 'PASS' : 'FAIL' };
  });
}


/** Generic observations reuse the existing DOM/network evaluators and failure signature. */
export function evaluateBrowser(rules:BrowserRule[], state:BrowserState|undefined, network:NetworkEvent[]):InvariantResult[]{
  return rules.flatMap<InvariantResult>(rule=>{
    if(rule.ruleType==='dom'){const observation=state?.dom.find(o=>o.selector===rule.selector);return evaluateDom([rule],state?.dom??[]).map(result=>({...result,expected:rule.expected??(rule.domOperator==='absent'?false:true),observed:rule.domOperator.startsWith('text-')?observation?.text:rule.domOperator==='visible'?observation?.visible:observation?.present}));}
    if(rule.ruleType==='network'){const matches=network.filter(e=>!rule.pathPattern||e.path.includes(rule.pathPattern));const observed=rule.networkOperator.startsWith('request-count')?matches.length:rule.networkOperator==='no-errors'?matches.filter(e=>e.status===null).length:matches.map(e=>e.status??'error').sort().join(',');return evaluateNetwork([rule],network).map(result=>({...result,expected:rule.expected,observed}));}
    const observed=rule.ruleType==='url'?state?.url:rule.ruleType==='console'?state?.consoleErrorCount:state?.values[rule.path];
    const base={id:rule.id,name:rule.name,severity:rule.severity,expected:rule.expected,observed};
    if(observed===undefined)return [{...base,status:'UNKNOWN' as const}];
    let pass=false;
    switch(rule.operator){case 'exists':pass=observed!==null;break;case 'eq':pass=observed===rule.expected;break;case 'ne':pass=observed!==rule.expected;break;case 'contains':pass=typeof observed==='string'&&typeof rule.expected==='string'&&observed.includes(rule.expected);break;case 'lte':case 'gte':if(typeof observed!=='number'||typeof rule.expected!=='number')return [{...base,status:'ERROR' as const}];pass=rule.operator==='lte'?observed<=rule.expected:observed>=rule.expected;}
    return [{...base,status:pass?'PASS' as const:'FAIL' as const}];
  });
}
