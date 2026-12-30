# env-gaps project rules

- Never print, log, or store values from .env files. Only key names.
- Keep runtime dependencies at zero. Use Node built-ins (`fs`, `path`, `util.parseArgs`).
- Keep code small and readable for a beginner.
- The user is on Windows PowerShell, so give PowerShell commands.
- All file paths shown in output must use forward slashes.
