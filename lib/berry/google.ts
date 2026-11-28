type CredentialResponse = { credential?: string };

type GoogleId = {
  initialize: (config: {
    client_id: string;
    callback: (response: CredentialResponse) => void;
    ux_mode?: "popup" | "redirect";
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: "standard" | "icon";
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      text?: "signin_with" | "signup_with" | "continue_with" | "signin";
      shape?: "rectangular" | "pill";
      logo_alignment?: "left" | "center";
      width?: number;
    },
  ) => void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const SCRIPT_SRC = "https://accounts.google.com/gsi/client";

let scriptPromise: Promise<void> | null = null;
let initializedFor = "";
let handler: ((credential: string) => void) | null = null;

export function googleClientId() {
  return process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
}

export function googleConfigured() {
  return Boolean(googleClientId());
}

/** Starts downloading Google's script early so the sign-in button is ready when the modal opens. */
export function preloadGoogleScript() {
  if (!googleConfigured()) return;
  loadScript().catch(() => {
    /* the modal shows the error if it is opened */
  });
}

function loadScript() {
  if (typeof window === "undefined") return Promise.reject(new Error("No window"));
  if (window.google?.accounts?.id) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Could not load Google sign-in. Check your connection."));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** Renders the official "Sign in with Google" button into `container`. */
export async function renderGoogleButton(
  container: HTMLElement,
  onCredential: (credential: string) => void,
  width?: number,
) {
  const clientId = googleClientId();
  if (!clientId) throw new Error("Google sign-in is not configured");

  await loadScript();
  const id = window.google?.accounts.id;
  if (!id) throw new Error("Google sign-in failed to load");

  handler = onCredential;
  if (initializedFor !== clientId) {
    id.initialize({
      client_id: clientId,
      ux_mode: "popup",
      auto_select: false,
      cancel_on_tap_outside: true,
      callback(response) {
        if (response.credential) handler?.(response.credential);
      },
    });
    initializedFor = clientId;
  }

  container.innerHTML = "";
  id.renderButton(container, {
    type: "standard",
    theme: "outline",
    size: "large",
    text: "continue_with",
    shape: "pill",
    logo_alignment: "left",
    width,
  });
}