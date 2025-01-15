import { CustomHeaders } from "../types.ts";

export interface TinderAuth {
    headers: CustomHeaders;
}

export interface Message {
    id: string;
    text: string;
    sender_id: string;
    timestamp: Date;
    is_sender: boolean;
}

export interface ConversationDetails {
    name: string;
    user_id: string;
    is_new_match: boolean;
    display_message: string;
    profile_photo?: string;
    age?: number;
    location?: {
        display_location?: string;
    };
}
