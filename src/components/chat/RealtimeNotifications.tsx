import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface RealtimeNotificationsProps {
    onNewMessage?: () => void;
}

export const RealtimeNotifications = ({
    onNewMessage,
}: RealtimeNotificationsProps) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        if (!user) return;

        // Initial count of unread messages (simplified for now)
        const fetchUnreadCount = async () => {
            const { count } = await supabase
                .from("messages")
                .select("id", { count: "exact", head: true })
                .eq("user_id", user.id)
                .eq("is_from_contact", true);

            setUnreadCount(count || 0);
        };

        fetchUnreadCount();

        // Set up real-time subscription for new messages
        const channel = supabase
            .channel("new-messages")
            .on(
                "postgres_changes",
                {
                    event: "INSERT",
                    schema: "public",
                    table: "messages",
                    filter: `user_id=eq.${user.id}`,
                },
                (payload) => {
                    const newMessage = payload.new;

                    // Only show notification for messages from contacts
                    if (newMessage.is_from_contact) {
                        setUnreadCount((prev) => prev + 1);

                        // Show toast notification
                        toast({
                            title: "Nova mensagem!",
                            description:
                                "Você recebeu uma nova mensagem no WhatsApp.",
                            duration: 5000,
                        });

                        // Call callback if provided
                        onNewMessage?.();
                    }
                }
            )
            .subscribe();

        return () => {
            channel.unsubscribe();
        };
    }, [user, toast, onNewMessage]);

    if (unreadCount === 0) return null;

    return (
        <Badge
            variant="destructive"
            className="absolute -top-1 -right-1 text-xs min-w-[1.25rem] h-5 rounded-full flex items-center justify-center"
        >
            {unreadCount > 99 ? "99+" : unreadCount}
        </Badge>
    );
};
