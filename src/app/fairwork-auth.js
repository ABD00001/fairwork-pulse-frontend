
"use client";

// Direct Cognito authentication using amazon-cognito-identity-js.
// No AWS Amplify Auth dependency.
import {
  CognitoUserPool,
  CognitoUser,
  CognitoUserAttribute,
  AuthenticationDetails,
} from "amazon-cognito-identity-js";

let pool;

function userPool() {
  if (!pool) {
    const UserPoolId =
      process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID;
    const ClientId =
      process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID;

    if (!UserPoolId || !ClientId) {
      throw new Error("Cognito configuration is missing.");
    }

    pool = new CognitoUserPool({ UserPoolId, ClientId });
  }

  return pool;
}

function cognitoUser(username) {
  return new CognitoUser({
    Username: username,
    Pool: userPool(),
  });
}

function unauthenticated() {
  const error = new Error("User is not authenticated.");
  error.name = "UserUnAuthenticatedException";
  return error;
}

function sessionResult(session) {
  const idToken = session.getIdToken();
  const accessToken = session.getAccessToken();
  const refreshToken = session.getRefreshToken();

  return {
    tokens: {
      idToken: {
        payload: idToken.decodePayload(),
        toString: () => idToken.getJwtToken(),
      },
      accessToken: {
        payload: accessToken.decodePayload(),
        toString: () => accessToken.getJwtToken(),
      },
      refreshToken,
    },
  };
}

export async function signUp({
  username,
  password,
  options = {},
}) {
  const attributes = Object.entries(
    options.userAttributes || {}
  ).map(
    ([Name, Value]) =>
      new CognitoUserAttribute({
        Name,
        Value: String(Value),
      })
  );

  return new Promise((resolve, reject) => {
    userPool().signUp(
      username,
      password,
      attributes,
      null,
      (error, result) => {
        if (error) return reject(error);

        resolve({
          isSignUpComplete: Boolean(result?.userConfirmed),
          userId: result?.userSub,
          nextStep: {
            signUpStep: result?.userConfirmed
              ? "DONE"
              : "CONFIRM_SIGN_UP",
          },
        });
      }
    );
  });
}

export async function confirmSignUp({
  username,
  confirmationCode,
}) {
  return new Promise((resolve, reject) => {
    cognitoUser(username).confirmRegistration(
      confirmationCode,
      true,
      (error) => {
        if (error) return reject(error);

        resolve({
          isSignUpComplete: true,
          nextStep: { signUpStep: "DONE" },
        });
      }
    );
  });
}

export async function resendSignUpCode({ username }) {
  return new Promise((resolve, reject) => {
    cognitoUser(username).resendConfirmationCode(
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
  });
}

export async function signIn({ username, password }) {
  const existing = userPool().getCurrentUser();

  if (existing) {
    try {
      const active = await fetchAuthSession();

      if (active.tokens?.idToken) {
        const error = new Error(
          "A user is already authenticated."
        );
        error.name = "UserAlreadyAuthenticatedException";
        throw error;
      }
    } catch (error) {
      if (
        error.name === "UserAlreadyAuthenticatedException"
      ) {
        throw error;
      }

      if (
        error.name !== "UserUnAuthenticatedException" &&
        error.name !== "NotAuthorizedException"
      ) {
        throw error;
      }
    }
  }

  const user = cognitoUser(username);
  const details = new AuthenticationDetails({
    Username: username,
    Password: password,
  });

  return new Promise((resolve, reject) => {
    user.authenticateUser(details, {
      onSuccess: () =>
        resolve({
          isSignedIn: true,
          nextStep: { signInStep: "DONE" },
        }),

      onFailure: (error) => {
        if (
          error?.code === "UserNotConfirmedException" ||
          error?.name === "UserNotConfirmedException"
        ) {
          return resolve({
            isSignedIn: false,
            nextStep: {
              signInStep: "CONFIRM_SIGN_UP",
            },
          });
        }

        reject(error);
      },

      newPasswordRequired: () =>
        reject(
          new Error(
            "A new password is required. This authentication flow is not yet supported."
          )
        ),

      mfaRequired: () =>
        reject(
          new Error(
            "MFA verification is required. This authentication flow is not yet supported."
          )
        ),

      totpRequired: () =>
        reject(
          new Error(
            "TOTP verification is required. This authentication flow is not yet supported."
          )
        ),

      customChallenge: () =>
        reject(
          new Error(
            "Additional authentication challenge is not yet supported."
          )
        ),

      selectMFAType: () =>
        reject(
          new Error(
            "MFA selection is not yet supported."
          )
        ),
    });
  });
}

export async function signOut() {
  const user = userPool().getCurrentUser();

  if (user) {
    user.signOut();
  }
}

export async function fetchAuthSession({
  forceRefresh = false,
} = {}) {
  const user = userPool().getCurrentUser();

  if (!user) {
    throw unauthenticated();
  }

  return new Promise((resolve, reject) => {
    user.getSession((error, session) => {
      if (error || !session) {
        return reject(error || unauthenticated());
      }

      if (forceRefresh) {
        const refreshToken = session.getRefreshToken();

        if (!refreshToken?.getToken()) {
          return reject(unauthenticated());
        }

        return user.refreshSession(
          refreshToken,
          (refreshError, refreshed) => {
            if (refreshError) {
              return reject(refreshError);
            }

            resolve(sessionResult(refreshed));
          }
        );
      }

      resolve(sessionResult(session));
    });
  });
}

export async function getCurrentUser() {
  const user = userPool().getCurrentUser();

  if (!user) {
    throw unauthenticated();
  }

  const session = await fetchAuthSession();

  return {
    username: user.getUsername(),
    userId: session.tokens.idToken.payload.sub,
    signInDetails: {
      loginId: user.getUsername(),
    },
  };
}

export async function fetchUserAttributes() {
  const user = userPool().getCurrentUser();

  if (!user) {
    throw unauthenticated();
  }

  await fetchAuthSession();

  return new Promise((resolve, reject) => {
    user.getUserAttributes((error, attributes) => {
      if (error) return reject(error);

      resolve(
        Object.fromEntries(
          (attributes || []).map((attribute) => [
            attribute.getName(),
            attribute.getValue(),
          ])
        )
      );
    });
  });
}

export async function getRole() {
  const session = await fetchAuthSession({
    forceRefresh: true,
  });

  const groups =
    session.tokens?.idToken?.payload?.[
      "cognito:groups"
    ] || [];

  return ["ADMIN", "EMPLOYER", "EMPLOYEE"].find(
    (group) => groups.includes(group)
  ) || null;
}

export function roleDestination(role) {
  return (
    {
      ADMIN: "/Admin/admindashboard",
      EMPLOYER: "/Employer/employerdashboard",
      EMPLOYEE: "/employeeoverview",
    }[role] || "/Login"
  );
}

export async function redeemRegistration(type, code) {
  const session = await fetchAuthSession();

  const token = session.tokens?.idToken?.toString();

  if (!token) {
    throw new Error("Sign in to finish registration.");
  }

  const endpoint =
    type === "employer"
      ? "/employer/registration/redeem"
      : "/workplace-associations/verify";

  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_BASE_URL}${endpoint}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ code }),
    }
  );

  const result = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(
      result.message ||
        `Registration failed (${res.status}).`
    );
  }

  return result;
}

// =============================================
// FORGOT PASSWORD - REQUEST RESET CODE
// =============================================

export async function resetPassword({ username }) {
  return new Promise((resolve, reject) => {
    cognitoUser(username.trim()).forgotPassword({
      onSuccess: (result) => {
        resolve(result);
      },

      onFailure: (error) => {
        reject(error);
      },

      inputVerificationCode: (result) => {
        resolve(result);
      },
    });
  });
}

// =============================================
// CONFIRM PASSWORD RESET
// =============================================

export async function confirmResetPassword({
  username,
  confirmationCode,
  newPassword,
}) {
  return new Promise((resolve, reject) => {
    cognitoUser(username.trim()).confirmPassword(
      confirmationCode.trim(),
      newPassword,
      {
        onSuccess: () => {
          resolve({ success: true });
        },

        onFailure: (error) => {
          reject(error);
        },
      }
    );
  });
}
