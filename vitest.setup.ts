import '@testing-library/jest-dom/vitest';

process.env.API_URL ??= 'http://localhost:5000';
process.env.NEXT_PUBLIC_APP_URL ??= 'http://localhost:3000';
process.env.PORT ??= '3000';
