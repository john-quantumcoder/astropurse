# Build Note

If you encounter JSX parsing errors like:
```
Unexpected token `.`. Expected ... , *,  (, [, :, , ?, = or an identifier
```

Run the clean build command:
```bash
npm run build:clean
```

This clears the Next.js cache before building to prevent Turbopack caching issues.
