export interface Message {
    id: string;
    text: string;
    sender_id: string;
    timestamp: Date;
    is_sender: boolean;
}

export interface BumbleAuth {
    headers?: Record<string, string>;
    cookies: {
        session: string;
        'HDR-X-User-id': string;
    };
}

export interface ConversationDetails {
    name: string;
    user_id: string;
    is_new_match: boolean;
    display_message: string;
    age?: number;
    location?: {
        display_location?: string;
    };
    profile_fields?: {
        about?: string;
    };
}

export interface ConversationWithHistory {
    conversation: ConversationDetails;
    messages: Message[];
} 