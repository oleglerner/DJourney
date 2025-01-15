export interface CustomHeaders {
    cookies?: Record<string, string>;
    headers?: Record<string, string>;
}

export interface PlatformAuth {
    platform: "bumble" | "tinder";
    type: "custom";
    headers: CustomHeaders;
}
