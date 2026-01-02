import { FC, useState, useEffect, useCallback } from "react";
import type { OfferWithPublicKey } from "../idl/types";
import { useEscrow } from "../hooks";
import { OfferCard } from "./OfferCard";
import { TakeOfferModal } from "./TakeOfferModal";
import { ToastContainer, useToast, ToastMessage } from "./Toast";

interface OffersListProps {
    refreshTrigger?: number;
}

export const OffersList: FC<OffersListProps> = ({ refreshTrigger }) => {
    const { getAllOffers, takeOffer, loading, walletAddress } = useEscrow();
    const [offers, setOffers] = useState<OfferWithPublicKey[]>([]);
    const [selectedOffer, setSelectedOffer] = useState<OfferWithPublicKey | null>(null);
    const [isLoading, setIsLoading] = useState(true);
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
        const allOffers = await getAllOffers();
        const otherOffers = allOffers.filter(
            (offer) => offer.offerMaker !== walletAddress
        );
        setOffers(otherOffers);
        setIsLoading(false);
    };

    useEffect(() => {
        loadOffers();
    }, [refreshTrigger, walletAddress]);

    const handleTakeOffer = async (offer: OfferWithPublicKey) => {
        setSelectedOffer(offer);
    };

    const confirmTakeOffer = async () => {
        if (!selectedOffer) return;

        const result = await takeOffer(selectedOffer);
        setSelectedOffer(null);

        if (result.success) {
            addToast(toast.success("Trade completed successfully! Check your wallet for the tokens.", result.data));
            loadOffers();
        } else {
            addToast(toast.error(result.error));
        }
    };

    if (isLoading) {
        return (
            <div className="empty-state">
                <div className="loader" style={{ width: 40, height: 40 }} />
                <p style={{ marginTop: 16 }}>Loading offers...</p>
            </div>
        );
    }

    if (offers.length === 0) {
        return (
            <>
                <ToastContainer toasts={toasts} onClose={removeToast} />
                <div className="empty-state">
                    <div className="empty-state-icon">📭</div>
                    <h3 className="empty-state-title">No Offers Available</h3>
                    <p className="empty-state-text">
                        There are no offers from other users yet. Be the first to create one!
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
                        isOwner={false}
                        onTake={handleTakeOffer}
                    />
                ))}
            </div>

            {selectedOffer && (
                <TakeOfferModal
                    offer={selectedOffer}
                    onClose={() => setSelectedOffer(null)}
                    onConfirm={confirmTakeOffer}
                    loading={loading}
                />
            )}
        </>
    );
};
