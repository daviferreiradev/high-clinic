declare global {
  interface Window {
    FB: {
      init: (params: {
        appId: string;
        version: string;
        xfbml: boolean;
      }) => void;
      login: (
        callback: (response: any) => void,
        options?: {
          config_id?: string;
          response_type?: string;
          override_default_response_type?: boolean;
          extras?: {
            setup?: any;
            featureType?: string;
            sessionInfoVersion?: string;
          };
        }
      ) => void;
    };
  }
}

export {};