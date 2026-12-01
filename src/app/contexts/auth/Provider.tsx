import { useEffect, useReducer, ReactNode } from "react";
import { Post, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";
import { isTokenValid, setSession } from "@/utils/jwt";
import { AuthProvider as AuthContext, AuthContextType } from "./context";
import { User } from "@/@types/user";

interface AuthAction {
  type:
    | "INITIALIZE"
    | "LOGIN_REQUEST"
    | "LOGIN_SUCCESS"
    | "LOGIN_DONE"
    | "LOGIN_ERROR"
    | "LOGOUT"
    | "SESSION_ESTABLISHED";
  payload?: Partial<AuthContextType>;
}

const initialState: AuthContextType = {
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,
  errorMessage: null,
  user: null,
  pendingToken: null,
  pendingEmail: null,
  login: async () => {},
  completeAuth: () => {},
  logout: async () => {},
};

const EXPIRES_AT_KEY = "authExpiresAt";
const SESSION_DURATION_MS = 2 * 60 * 60 * 1000; // 2 hours inactivity

const PENDING_TOKEN_KEY = "pendingToken";
const PENDING_EMAIL_KEY = "pendingEmail";
const COMPANY_KEY = "company";
const COMPANY_ID_KEY = "companyId";
const FINANCIAL_YEAR_ID_KEY = "financialYearId";

const isSessionExpired = () => {
  const expiresAt = window.localStorage.getItem(EXPIRES_AT_KEY);
  if (!expiresAt) return true;
  return Date.now() > Number(expiresAt);
};

const resetExpiry = () => {
  window.localStorage.setItem(
    EXPIRES_AT_KEY,
    String(Date.now() + SESSION_DURATION_MS),
  );
};

const clearStorage = () => {
  window.localStorage.removeItem("authToken");
  window.localStorage.removeItem("user");
  window.localStorage.removeItem(COMPANY_KEY);
  window.localStorage.removeItem(COMPANY_ID_KEY);
  window.localStorage.removeItem(FINANCIAL_YEAR_ID_KEY);
  window.localStorage.removeItem(PENDING_TOKEN_KEY);
  window.localStorage.removeItem(PENDING_EMAIL_KEY);
  window.localStorage.removeItem(EXPIRES_AT_KEY);
  window.sessionStorage.clear();
};

const reducerHandlers: Record<
  AuthAction["type"],
  (state: AuthContextType, action: AuthAction) => AuthContextType
> = {
  INITIALIZE: (state, action) => ({
    ...state,
    isAuthenticated: action.payload?.isAuthenticated ?? false,
    isInitialized: true,
    user: action.payload?.user ?? null,
  }),

  LOGIN_REQUEST: (state) => ({
    ...state,
    isLoading: true,
    errorMessage: null,
  }),

  LOGIN_SUCCESS: (state, action) => ({
    ...state,
    isAuthenticated: false,
    isLoading: false,
    errorMessage: null,
    pendingToken: action.payload?.pendingToken ?? null,
    pendingEmail: action.payload?.pendingEmail ?? null,
    user: action.payload?.user ?? null,
  }),

  LOGIN_DONE: (state) => ({
    ...state,
    isLoading: false,
  }),

  LOGIN_ERROR: (state, action) => ({
    ...state,
    errorMessage: action.payload?.errorMessage ?? "An error occurred",
    isLoading: false,
  }),

  LOGOUT: (state) => ({
    ...state,
    isAuthenticated: false,
    user: null,
    pendingToken: null,
    pendingEmail: null,
  }),

  SESSION_ESTABLISHED: (state, action) => ({
    ...state,
    isAuthenticated: true,
    isLoading: false,
    errorMessage: null,
    user: action.payload?.user ?? state.user,
    pendingToken: null,
    pendingEmail: null,
  }),
};

const reducer = (
  state: AuthContextType,
  action: AuthAction,
): AuthContextType => {
  const handler = reducerHandlers[action.type];
  return handler ? handler(state, action) : state;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // INITIALIZE SESSION
  useEffect(() => {
    const init = async () => {
      try {
        const authToken = window.localStorage.getItem("authToken");
        const companyStr = window.localStorage.getItem(COMPANY_KEY);
        const financialYearId = window.localStorage.getItem(
          FINANCIAL_YEAR_ID_KEY,
        );

        const loggedIn =
          !!authToken &&
          !!companyStr &&
          isTokenValid(authToken) &&
          !isSessionExpired();

        if (loggedIn) {
          setSession(authToken);

          const userStr = window.localStorage.getItem("user");
          const user = userStr ? JSON.parse(userStr) : null;

          dispatch({
            type: "INITIALIZE",
            payload: {
              // financial year select ho chuka ho tabhi poora authenticated
              isAuthenticated: !!financialYearId,
              user,
            },
          });
        } else {
          clearStorage();

          dispatch({
            type: "INITIALIZE",
            payload: { isAuthenticated: false, user: null },
          });
        }
      } catch (err) {
        console.error("Auth initialization error:", err);

        dispatch({
          type: "INITIALIZE",
          payload: { isAuthenticated: false, user: null },
        });
      }
    };

    init();
  }, []);

  // FORCE LOGOUT
  useEffect(() => {
    const handleForceLogout = () => {
      logout();
    };

    window.addEventListener("force-logout", handleForceLogout);

    return () => {
      window.removeEventListener("force-logout", handleForceLogout);
    };
  }, []);

  // SESSION EXPIRY AND ACTIVITY TRACKING
  useEffect(() => {
    if (!state.isAuthenticated) return;

    let timer: ReturnType<typeof setTimeout>;

    const scheduleCheck = () => {
      clearTimeout(timer);

      const expiresAt = Number(window.localStorage.getItem(EXPIRES_AT_KEY));
      const msLeft = expiresAt - Date.now();

      if (msLeft <= 0) {
        logout();
        toasterrormsg("Session expired due to inactivity.");
        return;
      }

      timer = setTimeout(scheduleCheck, msLeft);
    };

    const handleActivity = () => {
      resetExpiry();
      scheduleCheck();
    };

    const events = ["mousedown", "keydown", "scroll", "touchstart"];

    events.forEach((event) => {
      window.addEventListener(event, handleActivity);
    });

    scheduleCheck();

    return () => {
      clearTimeout(timer);

      events.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });
    };
  }, [state.isAuthenticated]);

  // STEP 1: COMPANY LOGIN
  const login = async (credentials: {
    email: string;
    password: string;
    role?: string;
  }) => {
    dispatch({ type: "LOGIN_REQUEST" });

    try {
      const response = await Post(
        "superadmin/company/login",
        {
          email: credentials.email,
          password: credentials.password,
        },
        false,
      );

      const result = response.data;

      if (!result.success) {
        throw new Error(result.message || "Login failed");
      }

      // backend (successResponse): { data: { companyId, companyName, email, token } }
      const data = result.data;
      const token = data?.token;

      if (!token) {
        throw new Error("Login token not received from server");
      }

      const company = {
        companyId: data.companyId,
        companyName: data.companyName,
        email: data.email,
      };

      const userData = {
        role: "Company",
        ...company,
        name: data.companyName,
      } as unknown as User;

      setSession(token);

      window.localStorage.setItem("authToken", token);
      window.localStorage.setItem(COMPANY_KEY, JSON.stringify(company));
      window.localStorage.setItem(COMPANY_ID_KEY, String(data.companyId));
      window.localStorage.setItem("user", JSON.stringify(userData));
      // naya login = purana financial year clear, select-company pe dobara chunna hai
      window.localStorage.removeItem(FINANCIAL_YEAR_ID_KEY);

      resetExpiry();

      window.localStorage.removeItem(PENDING_TOKEN_KEY);
      window.localStorage.removeItem(PENDING_EMAIL_KEY);

      // abhi authenticated nahi, select-company page baaki hai
      dispatch({
        type: "LOGIN_SUCCESS",
        payload: { user: userData },
      });

      toastsuccessmsg(result.message || "Login successfully");

      return { ...company, token };
    } catch (err: any) {
      const message =
        err?.response?.data?.message || err.message || "Login failed";

      toasterrormsg(message);

      dispatch({
        type: "LOGIN_ERROR",
        payload: { errorMessage: message },
      });

      throw err;
    }
  };

  // STEP 2: select-company page se (financial year choose karke)
const completeAuth = (
  financialYearId?: string,
  userOverride?: User,
  companyId?: string,
) => {
  const finalUser = userOverride ?? state.user;
  const token = window.localStorage.getItem("authToken");

  if (!token || !financialYearId) {
    toasterrormsg("Session expired. Please login again.");
    return;
  }

  setSession(token);

  window.localStorage.setItem(FINANCIAL_YEAR_ID_KEY, String(financialYearId));

  // companyId login pe pehle se save hai, sirf tab overwrite jab explicitly pass ho
  if (companyId) {
    window.localStorage.setItem(COMPANY_ID_KEY, String(companyId));
  }

  if (finalUser) {
    window.localStorage.setItem("user", JSON.stringify(finalUser));
  }

  resetExpiry();

  dispatch({
    type: "SESSION_ESTABLISHED",
    payload: { user: finalUser },
  });
};
  // LOGOUT
  const logout = async () => {
    setSession(null);
    clearStorage();
    dispatch({ type: "LOGOUT" });
  };

  if (!children) return null;

  return (
    <AuthContext
      value={{
        ...state,
        login,
        completeAuth,
        logout,
      }}
    >
      {children}
    </AuthContext>
  );
}