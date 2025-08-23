import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, X } from "lucide-react";

export const DebugEnvironment = () => {
    const envVars = {
        'VITE_GOOGLE_CLIENT_ID': import.meta.env.VITE_GOOGLE_CLIENT_ID,
        'VITE_N8N_WEBHOOK_GOOGLE_AUTH': import.meta.env.VITE_N8N_WEBHOOK_GOOGLE_AUTH,
        'VITE_N8N_WEBHOOK_CREATE_EVENT': import.meta.env.VITE_N8N_WEBHOOK_CREATE_EVENT,
        'VITE_SUPABASE_URL': import.meta.env.VITE_SUPABASE_URL,
        'VITE_SUPABASE_ANON_KEY': import.meta.env.VITE_SUPABASE_ANON_KEY
    };

    return (
        <div className="p-8 space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>🔍 Debug - Variáveis de Ambiente</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {Object.entries(envVars).map(([key, value]) => (
                        <div key={key} className="flex items-center justify-between p-3 border rounded-lg">
                            <div className="flex items-center space-x-3">
                                {value ? (
                                    <CheckCircle className="w-5 h-5 text-green-500" />
                                ) : (
                                    <X className="w-5 h-5 text-red-500" />
                                )}
                                <span className="font-mono text-sm">{key}</span>
                            </div>
                            <div className="text-right">
                                <div className={`text-sm ${value ? 'text-green-700' : 'text-red-700'}`}>
                                    {value ? '✅ Definida' : '❌ Não definida'}
                                </div>
                                <div className="text-xs text-muted-foreground font-mono">
                                    {value ? `${String(value).substring(0, 20)}...` : 'undefined'}
                                </div>
                            </div>
                        </div>
                    ))}

                    <Alert>
                        <AlertDescription className="space-y-2">
                            <div><strong>Modo:</strong> {import.meta.env.MODE}</div>
                            <div><strong>Prod:</strong> {import.meta.env.PROD ? 'true' : 'false'}</div>
                            <div><strong>Dev:</strong> {import.meta.env.DEV ? 'true' : 'false'}</div>
                            <div><strong>Base URL:</strong> {import.meta.env.BASE_URL}</div>
                        </AlertDescription>
                    </Alert>

                    <Alert>
                        <AlertDescription>
                            <strong>JSON das variáveis:</strong>
                            <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-auto">
                                {JSON.stringify(envVars, null, 2)}
                            </pre>
                        </AlertDescription>
                    </Alert>
                </CardContent>
            </Card>
        </div>
    );
};
