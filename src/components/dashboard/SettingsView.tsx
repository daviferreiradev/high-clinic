import { Settings } from "lucide-react";

export const SettingsView = () => {
    return (
        <div className="space-y-6 min-w-0">
            <div className="text-center py-12">
                <Settings className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-2xl font-bold mb-2">Configurações</h3>
                <p className="text-muted-foreground">
                    Painel de configurações será implementado em breve.
                </p>
            </div>
        </div>
    );
};
