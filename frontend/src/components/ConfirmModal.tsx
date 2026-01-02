import { FC } from "react";

interface ConfirmModalProps {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
    onCancel: () => void;
    loading?: boolean;
    variant?: "danger" | "warning" | "info";
}

export const ConfirmModal: FC<ConfirmModalProps> = ({
    title,
    message,
    confirmText = "Confirm",
    cancelText = "Cancel",
    onConfirm,
    onCancel,
    loading = false,
    variant = "warning",
}) => {
    const getVariantColor = () => {
        switch (variant) {
            case "danger":
                return "var(--error)";
            case "warning":
                return "var(--warning)";
            case "info":
                return "var(--accent-primary)";
            default:
                return "var(--warning)";
        }
    };

    const getVariantIcon = () => {
        switch (variant) {
            case "danger":
                return "⚠️";
            case "warning":
                return "⚡";
            case "info":
                return "ℹ️";
            default:
                return "⚡";
        }
    };

    return (
        <div className="modal-overlay" onClick={onCancel}>
            <div
                className="modal"
                onClick={(e) => e.stopPropagation()}
                style={{ maxWidth: 420 }}
            >
                <div className="modal-header">
                    <h3 className="modal-title">{title}</h3>
                    <button className="modal-close" onClick={onCancel}>
                        ×
                    </button>
                </div>

                <div className="modal-body">
                    <div
                        style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            textAlign: "center",
                            padding: "16px 0",
                        }}
                    >
                        <div
                            style={{
                                fontSize: 48,
                                marginBottom: 16,
                            }}
                        >
                            {getVariantIcon()}
                        </div>
                        <p
                            style={{
                                color: "var(--text-secondary)",
                                lineHeight: 1.6,
                            }}
                        >
                            {message}
                        </p>
                    </div>
                </div>

                <div className="modal-footer">
                    <button
                        className="btn btn-secondary"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        {cancelText}
                    </button>
                    <button
                        className="btn"
                        style={{
                            background: getVariantColor(),
                            color: "white",
                        }}
                        onClick={onConfirm}
                        disabled={loading}
                    >
                        {loading ? <span className="loader" /> : confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
};
