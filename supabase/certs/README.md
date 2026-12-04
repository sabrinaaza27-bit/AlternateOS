# Supabase public trust anchor

prod-ca-2021.crt is a public root CA, not a credential. Downloaded over verified HTTPS on 4 December 2026 from:

https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt

Supabase's [SSL guidance](https://supabase.com/docs/guides/platform/ssl-enforcement) requires the provider root for verify-full connections. The root subject is Supabase Root 2021 CA / Supabase Inc; it is a CA and expires 26 April 2031. The first attempted supabase.com/prod-ca-2021.crt URL returned 404; no certificate was trusted from that failed request.

- File SHA-256: 700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7
- Certificate SHA-256: 80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA

The server-only pg configuration pins this reviewed file and retains rejectUnauthorized:true with normal hostname verification. URL SSL options cannot overwrite that configuration. A provider CA rotation requires verifying the new source/certificate before changing the file and pin. A trusted operator may supply a CA via SUPABASE_CA_CERT. No TLS validation was disabled.
