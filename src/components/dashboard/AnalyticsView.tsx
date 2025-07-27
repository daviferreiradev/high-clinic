import { BarChart3 } from "lucide-react";

export const AnalyticsView = () => {
    return (
        <div className="space-y-6 min-w-0">
            <div className="text-center py-12">
                <BarChart3 className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-2xl font-bold mb-2">Analytics em Breve</h3>
                <p className="text-muted-foreground">
                    Dashboards detalhados com métricas de vendas, conversões e
                    performance estarão disponíveis em breve.
                </p>
            </div>
        </div>
    );
};
