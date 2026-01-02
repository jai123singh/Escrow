import { useState, useCallback, useMemo } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { AnchorProvider, AnchorError } from "@coral-xyz/anchor";
import { EscrowService } from "../services/escrowService";
import type {
    OfferWithPublicKey,
    MakeOfferParams,
    TakeOfferParams,
    RevokeOfferParams,
} from "../idl/types";
import { generateOfferId, validateOfferParams } from "../utils/programUtils";

type Result<T> = { success: true; data: T } | { success: false; error: string };

function parseError(err: unknown, action?: string): string {
    const actionLabel = action || "transaction";

    if (err instanceof AnchorError) {
        return err.error.errorMessage;
    }

    if (err && typeof err === "object") {
        const e = err as Record<string, unknown>;
        const fullMessage = e.message ? String(e.message) : "";
        const lowerMessage = fullMessage.toLowerCase();
        const logs = Array.isArray(e.logs) ? e.logs.join(" ").toLowerCase() : "";
        const combined = lowerMessage + " " + logs;

        if (
            combined.includes("user rejected") ||
            combined.includes("user cancelled") ||
            combined.includes("user denied") ||
            combined.includes("rejected the request") ||
            combined.includes("transaction was rejected")
        ) {
            return "Transaction cancelled by user";
        }

        if (combined.includes("insufficient funds") || combined.includes("not enough balance")) {
            return "Insufficient token balance. Please check your wallet balance.";
        }

        if (combined.includes("0x1") && combined.includes("tokenkeg")) {
            return "Token transfer failed: Insufficient funds in your wallet";
        }

        if (combined.includes("account not found") || combined.includes("account does not exist")) {
            return "Token account not found. You may need to create a token account first.";
        }

        if (combined.includes("already initialized")) {
            return "This offer already exists. Please try a different configuration.";
        }

        if (combined.includes("account to be already initialized")) {
            return "Token mint does not exist on this network. Please use valid devnet tokens.";
        }

        if (combined.includes("owned by a different program")) {
            return "Token program mismatch. Both tokens must use the same token program (SPL Token or Token-2022).";
        }

        if (combined.includes("blockhash not found") || combined.includes("blockhash expired")) {
            return "Transaction expired. Please try again.";
        }

        if (e.error && typeof e.error === "object") {
            const anchorErr = e.error as Record<string, unknown>;
            if (anchorErr.errorMessage && typeof anchorErr.errorMessage === "string") {
                return anchorErr.errorMessage;
            }
        }

        if (fullMessage && fullMessage.length < 200) {
            return fullMessage;
        }
    }

    return `Failed to ${actionLabel}. Please try again.`;
}

export function useEscrow() {
    const { connection } = useConnection();
    const wallet = useWallet();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const escrowService = useMemo(() => {
        if (!wallet.publicKey || !wallet.signTransaction) return null;

        const provider = new AnchorProvider(
            connection,
            wallet as any,
            { commitment: "confirmed" }
        );

        return new EscrowService(provider);
    }, [connection, wallet]);

    const makeOffer = useCallback(
        async (
            tokenMintA: string,
            tokenMintB: string,
            tokenAOfferedAmount: bigint,
            tokenBDemandedAmount: bigint
        ): Promise<Result<{ txSignature: string; offerId: bigint }>> => {
            if (!escrowService || !wallet.publicKey) {
                const errorMsg = "Wallet not connected";
                setError(errorMsg);
                return { success: false, error: errorMsg };
            }

            const validation = validateOfferParams(
                tokenAOfferedAmount,
                tokenBDemandedAmount,
                tokenMintA,
                tokenMintB
            );

            if (!validation.valid) {
                const errorMsg = validation.error || "Invalid parameters";
                setError(errorMsg);
                return { success: false, error: errorMsg };
            }

            setLoading(true);
            setError(null);

            try {
                const id = generateOfferId();

                const params: MakeOfferParams = {
                    id,
                    tokenAOfferedAmount,
                    tokenBDemandedAmount,
                    tokenMintA,
                    tokenMintB,
                };

                const txSignature = await escrowService.makeOffer(params, wallet.publicKey);

                return { success: true, data: { txSignature, offerId: id } };
            } catch (err: unknown) {
                const errorMsg = parseError(err, "create offer");
                setError(errorMsg);
                return { success: false, error: errorMsg };
            } finally {
                setLoading(false);
            }
        },
        [escrowService, wallet.publicKey]
    );

    const takeOffer = useCallback(
        async (offer: OfferWithPublicKey): Promise<Result<string>> => {
            if (!escrowService || !wallet.publicKey) {
                const errorMsg = "Wallet not connected";
                setError(errorMsg);
                return { success: false, error: errorMsg };
            }

            setLoading(true);
            setError(null);

            try {
                const params: TakeOfferParams = {
                    offerId: offer.id,
                    offerPublicKey: offer.publicKey,
                    offerMaker: offer.offerMaker,
                    tokenMintA: offer.tokenMintA,
                    tokenMintB: offer.tokenMintB,
                };

                const txSignature = await escrowService.takeOffer(params, wallet.publicKey);

                return { success: true, data: txSignature };
            } catch (err: unknown) {
                const errorMsg = parseError(err, "take offer");
                setError(errorMsg);
                return { success: false, error: errorMsg };
            } finally {
                setLoading(false);
            }
        },
        [escrowService, wallet.publicKey]
    );

    const revokeOffer = useCallback(
        async (offer: OfferWithPublicKey): Promise<Result<string>> => {
            if (!escrowService || !wallet.publicKey) {
                const errorMsg = "Wallet not connected";
                setError(errorMsg);
                return { success: false, error: errorMsg };
            }

            if (offer.offerMaker !== wallet.publicKey.toString()) {
                const errorMsg = "Only the offer maker can revoke";
                setError(errorMsg);
                return { success: false, error: errorMsg };
            }

            setLoading(true);
            setError(null);

            try {
                const params: RevokeOfferParams = {
                    offerId: offer.id,
                    offerPublicKey: offer.publicKey,
                    tokenMintA: offer.tokenMintA,
                };

                const txSignature = await escrowService.revokeOffer(params, wallet.publicKey);

                return { success: true, data: txSignature };
            } catch (err: unknown) {
                const errorMsg = parseError(err, "revoke offer");
                setError(errorMsg);
                return { success: false, error: errorMsg };
            } finally {
                setLoading(false);
            }
        },
        [escrowService, wallet.publicKey]
    );

    const getOffer = useCallback(
        async (offerPublicKey: string): Promise<OfferWithPublicKey | null> => {
            if (!escrowService) return null;

            try {
                return await escrowService.getOffer(offerPublicKey);
            } catch {
                return null;
            }
        },
        [escrowService]
    );

    const getAllOffers = useCallback(async (): Promise<OfferWithPublicKey[]> => {
        if (!escrowService) return [];

        setLoading(true);
        try {
            return await escrowService.getAllOffers();
        } catch {
            return [];
        } finally {
            setLoading(false);
        }
    }, [escrowService]);

    const getMyOffers = useCallback(async (): Promise<OfferWithPublicKey[]> => {
        if (!escrowService || !wallet.publicKey) return [];

        setLoading(true);
        try {
            return await escrowService.getOffersByMaker(wallet.publicKey.toString());
        } catch {
            return [];
        } finally {
            setLoading(false);
        }
    }, [escrowService, wallet.publicKey]);

    const getTokenBalance = useCallback(
        async (tokenMint: string): Promise<bigint> => {
            if (!escrowService || !wallet.publicKey) return BigInt(0);

            try {
                return await escrowService.getTokenBalance(tokenMint, wallet.publicKey.toString());
            } catch {
                return BigInt(0);
            }
        },
        [escrowService, wallet.publicKey]
    );

    const getMintDecimals = useCallback(
        async (tokenMint: string): Promise<number> => {
            if (!escrowService) return 9;

            try {
                return await escrowService.getMintDecimals(tokenMint);
            } catch {
                return 9;
            }
        },
        [escrowService]
    );

    return {
        makeOffer,
        takeOffer,
        revokeOffer,
        getOffer,
        getAllOffers,
        getMyOffers,
        getTokenBalance,
        getMintDecimals,
        loading,
        error,
        clearError: () => setError(null),
        isConnected: !!wallet.publicKey,
        walletAddress: wallet.publicKey?.toString() || null,
    };
}
