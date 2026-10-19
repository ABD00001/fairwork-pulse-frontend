# FairWork Pulse: Phase 1 frontend integration

1. Copy .env.local.example to .env.local.
2. Run npm install and npm run dev.
3. Register through /Login/EmployeeReg or /Login/EmployerReg.
4. Confirm the Cognito email code at /Login/confirm.
5. Enter the account password and workplace/employer code at /Login/complete.
6. A successful redemption signs in again and redirects to the role dashboard.

Note: API Gateway CORS must allow http://localhost:3000 and the deployed Amplify domain, including OPTIONS and Authorization. The role dashboard pages still use sample data and require separate access protection/API integration. Forgot password and MFA challenges are not implemented in this phase.
