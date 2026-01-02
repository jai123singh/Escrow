import { FC, useState, useCallback } from "react";
import { DEVNET_TOKENS, Token, getListTokenProgram } from "../constants";
import { useEscrow } from "../hooks";
import { toTokenAmount } from "../utils";
import { ToastContainer, useToast, ToastMessage } from "./Toast";

interface CreateOfferProps {
    onSuccess?: () => void;
}

export const CreateOffer: FC<CreateOfferProps> = ({ onSuccess }) => {
    const { makeOffer, loading, isConnected, getMintDecimals } = useEscrow();

    const [tokenA, setTokenA] = useState<Token | null>(null);
    const [tokenB, setTokenB] = useState<Token | null>(null);
    const [amountA, setAmountA] = useState("");
    const [amountB, setAmountB] = useState("");
    const [customMintA, setCustomMintA] = useState("");
    const [customMintB, setCustomMintB] = useState("");
    const [useCustomA, setUseCustomA] = useState(false);
    const [useCustomB, setUseCustomB] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [toasts, setToasts] = useState<ToastMessage[]>([]);
    const toast = useToast();

    const addToast = useCallback((newToast: ToastMessage) => {
        setToasts((prev) => [...prev, newToast]);
    }, []);

    const removeToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const showCustomMintWarning = useCustomA || useCustomB;
    const tokenProgramType = getListTokenProgram();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const mintA = useCustomA ? customMintA.trim() : tokenA?.mint;
        const mintB = useCustomB ? customMintB.trim() : tokenB?.mint;

        if (!mintA || !mintB) {
            setError("Please select both tokens");
            return;
        }

        if (!amountA.trim() || !amountB.trim()) {
            setError("Please enter both amounts");
            return;
        }

        const parsedAmountA = parseFloat(amountA);
        const parsedAmountB = parseFloat(amountB);

        if (isNaN(parsedAmountA) || isNaN(parsedAmountB)) {
            setError("Please enter valid numbers");
            return;
        }

        if (!isFinite(parsedAmountA) || !isFinite(parsedAmountB)) {
            setError("Please enter valid finite numbers");
            return;
        }

        if (parsedAmountA <= 0) {
            setError("Offer amount must be greater than zero");
            return;
        }

        if (parsedAmountB <= 0) {
            setError("Requested amount must be greater than zero");
            return;
        }

        if (mintA === mintB) {
            setError("Tokens must be different");
            return;
        }

        if (useCustomA && (mintA.length < 32 || mintA.length > 44)) {
            setError("Invalid token A mint address");
            return;
        }

        if (useCustomB && (mintB.length < 32 || mintB.length > 44)) {
            setError("Invalid token B mint address");
            return;
        }

        try {
            const decimalsA = useCustomA ? await getMintDecimals(mintA) : tokenA!.decimals;
            const decimalsB = useCustomB ? await getMintDecimals(mintB) : tokenB!.decimals;

            const tokenAAmount = toTokenAmount(parsedAmountA, decimalsA);
            const tokenBAmount = toTokenAmount(parsedAmountB, decimalsB);

            if (tokenAAmount <= BigInt(0) || tokenBAmount <= BigInt(0)) {
                setError("Amount too small for token decimals");
                return;
            }

            const result = await makeOffer(mintA, mintB, tokenAAmount, tokenBAmount);

            if (result.success) {
                addToast(toast.success("Offer created successfully! Your tokens are now in escrow.", result.data.txSignature));
                setAmountA("");
                setAmountB("");
                setTokenA(null);
                setTokenB(null);
                setCustomMintA("");
                setCustomMintB("");
                onSuccess?.();
            } else {
                addToast(toast.error(result.error));
            }
        } catch (err: unknown) {
            if (err && typeof err === "object" && "message" in err) {
                setError(String((err as { message: string }).message));
            } else {
                setError("Failed to create offer");
            }
        }
    };

    if (!isConnected) {
        return null;
    }

    return (
        <>
            <ToastContainer toasts={toasts} onClose={removeToast} />
            <div className="create-offer-wrapper">
                <div className="create-offer-card">
                    <div className="create-offer-header">
                        <h2>Create Offer</h2>
                        <p>Exchange tokens securely with escrow</p>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="offer-section">
                            <div className="offer-section-label">You Offer</div>
                            <div className="offer-input-group">
                                <div className="token-select-wrapper">
                                    {!useCustomA ? (
                                        <select
                                            className="token-select"
                                            value={tokenA?.mint || ""}
                                            onChange={(e) => {
                                                const token = DEVNET_TOKENS.find((t) => t.mint === e.target.value);
                                                setTokenA(token || null);
                                            }}
                                        >
                                            <option value="">Select token</option>
                                            {DEVNET_TOKENS.map((token) => (
                                                <option key={token.mint} value={token.mint}>
                                                    {token.symbol} - {token.name}
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <input
                                            type="text"
                                            className="mint-input"
                                            placeholder="Mint address"
                                            value={customMintA}
                                            onChange={(e) => setCustomMintA(e.target.value)}
                                        />
                                    )}
                                    <button
                                        type="button"
                                        className="toggle-custom-btn"
                                        onClick={() => setUseCustomA(!useCustomA)}
                                    >
                                        {useCustomA ? "List" : "Custom"}
                                    </button>
                                </div>
                                <input
                                    type="number"
                                    className="amount-input"
                                    placeholder="0.00"
                                    value={amountA}
                                    onChange={(e) => setAmountA(e.target.value)}
                                    step="any"
                                    min="0"
                                />
                            </div>
                        </div>

                        <div className="offer-divider"></div>

                        <div className="offer-section">
                            <div className="offer-section-label">You Want</div>
                            <div className="offer-input-group">
                                <div className="token-select-wrapper">
                                    {!useCustomB ? (
                                        <select
                                            className="token-select"
                                            value={tokenB?.mint || ""}
                                            onChange={(e) => {
                                                const token = DEVNET_TOKENS.find((t) => t.mint === e.target.value);
                                                setTokenB(token || null);
                                            }}
                                        >
                                            <option value="">Select token</option>
                                            {DEVNET_TOKENS.map((token) => (
                                                <option key={token.mint} value={token.mint}>
                                                    {token.symbol} - {token.name}
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <input
                                            type="text"
                                            className="mint-input"
                                            placeholder="Mint address"
                                            value={customMintB}
                                            onChange={(e) => setCustomMintB(e.target.value)}
                                        />
                                    )}
                                    <button
                                        type="button"
                                        className="toggle-custom-btn"
                                        onClick={() => setUseCustomB(!useCustomB)}
                                    >
                                        {useCustomB ? "List" : "Custom"}
                                    </button>
                                </div>
                                <input
                                    type="number"
                                    className="amount-input"
                                    placeholder="0.00"
                                    value={amountB}
                                    onChange={(e) => setAmountB(e.target.value)}
                                    step="any"
                                    min="0"
                                />
                            </div>
                        </div>

                        {showCustomMintWarning && (
                            <div className="warning-box">
                                <span className="warning-icon">⚠️</span>
                                <span>
                                    Both tokens must use the same token program (either Token-2022 or SPL Token).
                                    Listed tokens use <strong>{tokenProgramType === "spl-token" ? "SPL Token" : "Token-2022"}</strong>.
                                    Ensure both mints use the same token program.
                                </span>
                            </div>
                        )}

                        {error && (
                            <div className="error-box">
                                <span className="error-icon">✕</span>
                                <span>{error}</span>
                            </div>
                        )}

                        <button type="submit" className="submit-btn" disabled={loading}>
                            {loading ? <span className="loader" /> : "Create Offer"}
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
};
