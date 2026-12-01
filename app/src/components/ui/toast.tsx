import { Toast } from "@base-ui/react/toast";
import { CircleCheck, Info, OctagonX, X } from "lucide-react";
import type { ReactNode } from "react";
import { toastManager } from "../../lib/toast";
import "./toast.css";

const icons: Record<string, ReactNode> = {
  success: <CircleCheck aria-hidden="true" />,
  error: <OctagonX aria-hidden="true" />,
  info: <Info aria-hidden="true" />,
};

function ToastList() {
  const { toasts } = Toast.useToastManager();
  return toasts.map((item) => (
    <Toast.Root key={item.id} toast={item} className="app-toast" data-kind={item.type ?? "info"}>
      <Toast.Content className="app-toast-content">
        <span className="app-toast-icon">{icons[item.type ?? "info"]}</span>
        <div className="app-toast-text">
          <Toast.Title className="app-toast-title" />
          <Toast.Description className="app-toast-description" />
        </div>
        <Toast.Close className="app-toast-close" aria-label="Dismiss notification">
          <X aria-hidden="true" />
        </Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ));
}

/** Renders toasts from `lib/toast`. Mount once near the root. */
export function Toaster({ children }: { children?: ReactNode }) {
  return (
    <Toast.Provider toastManager={toastManager} limit={4}>
      {children}
      <Toast.Portal>
        <Toast.Viewport className="app-toast-viewport">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}
