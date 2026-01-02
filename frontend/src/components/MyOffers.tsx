import { FC, useState, useEffect, useCallback } from "react";
import type { OfferWithPublicKey } from "../idl/types";
import { useEscrow } from "../hooks";
import { OfferCard } from "./OfferCard";
import { ConfirmModal } from "./ConfirmModal";
import { ToastContainer, useToast, ToastMessage } from "./Toast";

interface MyOffersProps {
    refreshTrigger?: number;
}

export const MyOffers: FC<MyOffersProps> = ({ refreshTrigger }) => {
    const { getMyOffers, revokeOffer, loading, walletAddress } = useEscrow();
    const [offers, setOffers] = useState<OfferWithPublicKey[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedOffer, setSelectedOffer] = useState<OfferWithPublicKey | null>(null);
    const [toasts, setToasts] = useState<ToastMessage[]>([]);
    const toast = useToast();

    const addToast = useCallback((newToast: ToastMessage) => {
        setToasts((prev) => [...prev, newToast]);
    }, []);

    const removeToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const loadOffers = async () => {
        setIsLoading(true);
        const myOffers = await getMyOffers();
        setOffers(myOffers);
        setIsLoading(false);
    };

    useEffect(() => {
        if (walletAddress) {
            loadOffers();
        }
    }, [refreshTrigger, walletAddress]);

    const handleRevoke = (offer: OfferWithPublicKey) => {
        setSelectedOffer(offer);
    };

    const confirmRevoke = async () => {
        if (!selectedOffer) return;

        const result = await revokeOffer(selectedOffer);
        setSelectedOffer(null);

        if (result.success) {
            addToast(toast.success("Offer revoked successfully! Tokens returned to your wallet.", result.data));
            loadOffers();
        } else {
            addToast(toast.error(result.error));
        }
    };

    const cancelRevoke = () => {
        setSelectedOffer(null);
    };

    if (!walletAddress) {
        return null;
    }

    if (isLoading) {
        return (
            <div className="empty-state">
                <div className="loader" style={{ width: 40, height: 40 }} />
                <p style={{ marginTop: 16 }}>Loading your offers...</p>
            </div>
        );
    }

    if (offers.length === 0) {
        return (
            <>
                <ToastContainer toasts={toasts} onClose={removeToast} />
                <div className="empty-state">
                    <div className="empty-state-icon">📋</div>
                    <h3 className="empty-state-title">No Active Offers</h3>
                    <p className="empty-state-text">
                        You haven't created any offers yet. Go to Create Offer to make your first one!
                    </p>
                </div>
            </>
        );
    }

    return (
        <>
            <ToastContainer toasts={toasts} onClose={removeToast} />

            <div className="offers-grid">
                {offers.map((offer) => (
                    <OfferCard
                        key={offer.publicKey}
                        offer={offer}
                        isOwner={true}
                        onRevoke={handleRevoke}
                    />
                ))}
            </div>

            {selectedOffer && (
                <ConfirmModal
                    title="Revoke Offer"
                    message="Are you sure you want to revoke this offer? The tokens you deposited will be returned to your wallet."
                    confirmText="Revoke Offer"
                    cancelText="Keep Offer"
                    variant="warning"
                    onConfirm={confirmRevoke}
                    onCancel={cancelRevoke}
                    loading={loading}
                />
            )}
        </>
    );
};
