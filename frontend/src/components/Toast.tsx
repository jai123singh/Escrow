import { FC, useEffect } from "react";

export interface ToastMessage {
    id: string;
    type: "success" | "error" | "info" | "warning";
    message: string;
    txSignature?: string;
}

interface ToastProps {
    toast: ToastMessage;
    onClose: (id: string) => void;
}

const SOLSCAN_DEVNET_URL = "https://solscan.io/tx";

export const Toast: FC<ToastProps> = ({ toast, onClose }) => {
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose(toast.id);
        }, 8000);

        return () => clearTimeout(timer);
    }, [toast.id, onClose]);

    const getIcon = () => {
        switch (toast.type) {
            case "success":
                return "✅";
            case "error":
                return "❌";
            case "warning":
                return "⚠️";
            case "info":
                return "ℹ️";
        }
    };

    const getBackgroundColor = () => {
        switch (toast.type) {
            case "success":
                return "rgba(34, 197, 94, 0.15)";
            case "error":
                return "rgba(239, 68, 68, 0.15)";
            case "warning":
                return "rgba(245, 158, 11, 0.15)";
            case "info":
                return "rgba(99, 102, 241, 0.15)";
        }
    };

    const getBorderColor = () => {
        switch (toast.type) {
            case "success":
                return "var(--success)";
            case "error":
                return "var(--error)";
            case "warning":
                return "var(--warning)";
            case "info":
                return "var(--accent-primary)";
        }
    };

    return (
        <div
            style={{
                background: getBackgroundColor(),
                border: `1px solid ${getBorderColor()}`,
                borderRadius: "var(--radius-md)",
                padding: "16px",
                marginBottom: "12px",
                display: "flex",
                alignItems: "flex-start",
                gap: "12px",
                animation: "slideIn 0.3s ease",
                backdropFilter: "blur(10px)",
                boxShadow: "0 4px 20px rgba(0, 0, 0, 0.3)",
            }}
        >
            <span style={{ fontSize: "20px" }}>{getIcon()}</span>
            <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontWeight: 500 }}>{toast.message}</p>
                {toast.txSignature && (
                    <a
                        href={`${SOLSCAN_DEVNET_URL}/${toast.txSignature}?cluster=devnet`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                            color: "var(--accent-primary)",
                            fontSize: "13px",
                            marginTop: "8px",
                            display: "inline-block",
                            textDecoration: "none",
                        }}
                    >
                        View on Solscan →
                    </a>
                )}
            </div>
            <button
                onClick={() => onClose(toast.id)}
                style={{
                    background: "transparent",
                    border: "none",
                    color: "var(--text-muted)",
                    cursor: "pointer",
                    fontSize: "18px",
                    padding: 0,
                    lineHeight: 1,
                }}
            >
                ×
            </button>
        </div>
    );
};

interface ToastContainerProps {
    toasts: ToastMessage[];
    onClose: (id: string) => void;
}

export const ToastContainer: FC<ToastContainerProps> = ({ toasts, onClose }) => {
    if (toasts.length === 0) return null;

    return (
        <div
            style={{
                position: "fixed",
                top: "20px",
                left: "50%",
                transform: "translateX(-50%)",
                width: "420px",
                maxWidth: "calc(100vw - 40px)",
                zIndex: 9999,
            }}
        >
            {toasts.map((toast) => (
                <Toast key={toast.id} toast={toast} onClose={onClose} />
            ))}
        </div>
    );
};

export const useToast = () => {
    const generateId = () => Math.random().toString(36).substring(2, 9);

    const createToast = (
        type: ToastMessage["type"],
        message: string,
        txSignature?: string
    ): ToastMessage => ({
        id: generateId(),
        type,
        message,
        txSignature,
    });

    return {
        success: (message: string, txSignature?: string) =>
            createToast("success", message, txSignature),
        error: (message: string) => createToast("error", message),
        warning: (message: string) => createToast("warning", message),
        info: (message: string) => createToast("info", message),
    };
};
