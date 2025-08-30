// Google Calendar Integration - TEMPORARILY DISABLED
// This component has been temporarily disabled to focus on internal calendar functionality.
// The full implementation is available in GoogleCalendarConnection.disabled.tsx

interface GoogleCalendarConnectionProps {
    onConnectionChange?: (connected: boolean) => void;
}

export const GoogleCalendarConnection = ({
    onConnectionChange,
}: GoogleCalendarConnectionProps) => {
    // Always report as disconnected while disabled
    if (onConnectionChange) {
        onConnectionChange(false);
    }

    return (
        <div className="p-6 border rounded-lg bg-muted/10">
            <div className="text-center space-y-2">
                <h3 className="font-medium text-muted-foreground">
                    Integração Google Calendar
                </h3>
                <p className="text-sm text-muted-foreground">
                    Temporariamente desabilitada para focar na funcionalidade de
                    calendário interno.
                </p>
                <p className="text-xs text-muted-foreground/70">
                    A integração completa está disponível e pode ser reativada
                    quando necessário.
                </p>
            </div>
        </div>
    );
};
