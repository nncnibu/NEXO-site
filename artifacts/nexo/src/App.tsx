import { useEffect, useRef } from "react";
import {
  ClerkProvider,
  SignIn,
  SignUp,
  Show,
  useClerk,
} from "@clerk/react";
import {
  Switch,
  Route,
  useLocation,
  Router as WouterRouter,
  Redirect,
} from "wouter";
import {
  QueryClientProvider,
  useQueryClient,
} from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { queryClient } from "@/lib/queryClient";
import AppShell from "@/components/AppShell";
import HomePage from "@/pages/Home";
import ExplorePage from "@/pages/Explore";
import UploadPage from "@/pages/Upload";
import NotificationsPage from "@/pages/Notifications";
import ProfilePage from "@/pages/Profile";
import UserProfilePage from "@/pages/UserProfile";
import ContentDetailPage from "@/pages/ContentDetail";
import WatchPage from "@/pages/Watch";
import ShortsPage from "@/pages/Shorts";
import LandingPage from "@/pages/Landing";
import AdminPage from "@/pages/Admin";
import NotFound from "@/pages/not-found";

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as
  | string
  | undefined;
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL as
  | string
  | undefined;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

const clerkAppearance = {
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${typeof window !== "undefined" ? window.location.origin : ""}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "#f43f5e",
    colorForeground: "#fafafa",
    colorMutedForeground: "#a1a1aa",
    colorDanger: "#ef4444",
    colorBackground: "#0a0a0f",
    colorInput: "#18181b",
    colorInputForeground: "#fafafa",
    colorNeutral: "#27272a",
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full",
    cardBox:
      "bg-zinc-950 border border-zinc-800 rounded-2xl w-[400px] max-w-full overflow-hidden shadow-2xl",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-zinc-950 !rounded-none",
    headerTitle: "text-zinc-50 text-xl font-semibold",
    headerSubtitle: "text-zinc-400 text-sm",
    socialButtonsBlockButton:
      "bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 transition-colors",
    socialButtonsBlockButtonText: "text-zinc-50 font-medium",
    formFieldLabel: "text-zinc-300 text-sm font-medium",
    formFieldInput:
      "bg-zinc-900 border border-zinc-800 text-zinc-50 placeholder:text-zinc-500",
    formButtonPrimary:
      "bg-rose-500 hover:bg-rose-400 text-white font-semibold transition-colors",
    footerAction: "bg-zinc-950",
    footerActionText: "text-zinc-500 text-sm",
    footerActionLink: "text-rose-400 hover:text-rose-300 font-medium",
    dividerLine: "bg-zinc-800",
    dividerText: "text-zinc-500 text-xs uppercase tracking-wider",
    identityPreviewEditButton: "text-rose-400 hover:text-rose-300",
    formFieldSuccessText: "text-emerald-400 text-xs",
    alert: "bg-zinc-900 border border-zinc-800",
    alertText: "text-zinc-300 text-sm",
    otpCodeFieldInput:
      "bg-zinc-900 border border-zinc-800 text-zinc-50",
    formFieldRow: "space-y-2",
    main: "px-6 py-6",
    logoBox: "mb-4",
    logoImage: "h-9",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
        fallbackRedirectUrl={`${basePath}/`}
      />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
        fallbackRedirectUrl={`${basePath}/`}
      />
    </div>
  );
}

function HomeOrLanding() {
  return (
    <>
      <Show when="signed-in">
        <AppShell>
          <HomePage />
        </AppShell>
      </Show>
      <Show when="signed-out">
        <LandingPage />
      </Show>
    </>
  );
}

function Authed({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Show when="signed-in">{children}</Show>
      <Show when="signed-out">
        <Redirect to="/sign-in" />
      </Show>
    </>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey!}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <Switch>
            <Route path="/" component={HomeOrLanding} />
            <Route path="/sign-in/*?" component={SignInPage} />
            <Route path="/sign-up/*?" component={SignUpPage} />
            <Route path="/explore">
              <AppShell>
                <ExplorePage />
              </AppShell>
            </Route>
            <Route path="/shorts">
              <ShortsPage />
            </Route>
            <Route path="/upload">
              <Authed>
                <AppShell>
                  <UploadPage />
                </AppShell>
              </Authed>
            </Route>
            <Route path="/notifications">
              <Authed>
                <AppShell>
                  <NotificationsPage />
                </AppShell>
              </Authed>
            </Route>
            <Route path="/profile">
              <Authed>
                <AppShell>
                  <ProfilePage />
                </AppShell>
              </Authed>
            </Route>
            <Route path="/admin">
              <Authed>
                <AppShell>
                  <AdminPage />
                </AppShell>
              </Authed>
            </Route>
            <Route path="/user/:id">
              {(params) => (
                <AppShell>
                  <UserProfilePage id={params.id} />
                </AppShell>
              )}
            </Route>
            <Route path="/content/:id">
              {(params) => (
                <AppShell>
                  <ContentDetailPage id={params.id} />
                </AppShell>
              )}
            </Route>
            <Route path="/watch/:id">
              {(params) => <WatchPage id={params.id} />}
            </Route>
            <Route component={NotFound} />
          </Switch>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

export default function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}
