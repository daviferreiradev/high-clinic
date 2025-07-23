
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
          scope?: string;
          response_type?: string;
          redirect_uri?: string;
          config_id?: string;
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
