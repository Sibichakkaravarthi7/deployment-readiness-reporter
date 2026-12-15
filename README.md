# Deployment Readiness Reporter

A dependency-free CLI for FDE environment discovery and release prerequisites. It checks Node versions, required environment variables, files, and HTTP health endpoints, then prints a JSON report with remediation steps.

## Run

Use Node.js 22 or later.

```sh
npm start
node reporter.mjs checks.example.json
npm test
```

Exit codes are 0 when all checks pass, 1 when prerequisites fail, and 2 for invalid top-level configuration or an unreadable input file. File paths resolve relative to the configuration file.

## Configure

Copy checks.example.json and add checks such as

```json
{"checks":[
  {"name":"API ready","type":"http","url":"https://your-api.example/health","status":200,"fix":"Start the API and verify its health endpoint."},
  {"name":"API credential","type":"env","key":"API_TOKEN","fix":"Configure API_TOKEN in your deployment environment."}
]}
```

HTTP checks have a five-second timeout and report redirects as their original status. Environment values are never printed. Each failed check includes a fix field. Review and run configurations from trusted sources because HTTP checks make requests to the configured endpoints.

The tool checks concrete prerequisites. It does not prove that a release is safe or exercise the application's full business workflow. Integrate its exit code into your existing deployment gate.

Created for Sibi Chakkaravarthi's portfolio.
