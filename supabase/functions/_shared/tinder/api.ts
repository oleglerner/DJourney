import { logger } from "../logger.ts";
import { CustomHeaders } from "../types.ts";
import { ConversationDetails, Message, TinderAuth } from "./types.ts";

export class TinderAPI {
    private static readonly BASE_URL = "https://api.gotinder.com";
    private auth: TinderAuth;

    constructor(auth: TinderAuth) {
        this.auth = auth;
    }

    private getHeaders(): Record<string, string> {
        const headers: Record<string, string> = {
            "Content-Type": "application/json",
            "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
            "Platform": "web",
            "X-Auth-Token": this.auth.headers.cookies?.["X-Auth-Token"] || "",
            "Persistent-Device-Id":
                this.auth.headers.cookies?.["Persistent-Device-Id"] || "",
            "User-Session-Id": this.auth.headers.cookies?.["User-Session-Id"] ||
                "",
            "App-Session-Id": this.auth.headers.cookies?.["App-Session-Id"] ||
                "",
            "App-Version": "1047100",
            "Os-Version": "web",
            "Accept": "application/json",
            "Accept-Language": "en-US,en;q=0.9",
            "Accept-Encoding": "gzip, deflate, br",
            "Origin": "https://tinder.com",
            "Referer": "https://tinder.com/",
        };

        // Add any additional custom headers
        if (this.auth.headers.headers) {
            Object.assign(headers, this.auth.headers.headers);
        }

        return headers;
    }

    private async makeRequest(
        endpoint: string,
        method = "GET",
        body?: Record<string, unknown>,
    ): Promise<any> {
        const url = `${TinderAPI.BASE_URL}${endpoint}`;
        const headers = this.getHeaders();

        try {
            const response = await fetch(url, {
                method,
                headers,
                body: body ? JSON.stringify(body) : undefined,
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            logger.error(`Request to ${endpoint} failed:`, error);
            throw error;
        }
    }

    async getMatches(): Promise<ConversationDetails[]> {
        const response = await this.makeRequest("/v2/matches?count=100");
        return response.data.matches.map((match: any) => ({
            name: match.person.name,
            id: match._id,
            user_id: match.person._id,
            is_new_match: !match.seen,
            waiting_for_reply: match.person._id === match.messages[0]?.from,
            display_message: match.last_message?.message || "",
            profile_photo: match.person.photos[0]?.url,
            age: match.person.birth_date
                ? this.calculateAge(match.person.birth_date)
                : undefined,
            location: {
                display_location: match.person.city?.name,
            },
        }));
    }

    async getConversationsAwaitingReply(): Promise<ConversationDetails[]> {
        const conversations = await this.getMatches();
        return conversations.filter((conv) => !!conv.waiting_for_reply);
    }

    async getMessages(matchId: string, userId: string): Promise<Message[]> {
        const response = await this.makeRequest(
            `/v2/matches/${matchId}/messages?count=100`,
        );
        return response.data.messages.map((msg: any) => ({
            ...msg,
            id: msg._id,
            text: msg.message,
            sender_id: msg.from,
            timestamp: new Date(msg.sent_date),
            is_sender: userId !== msg.from,
        }));
    }

    async sendMessage(matchId: string, message: string): Promise<boolean> {
        try {
            await this.makeRequest(
                `/user/matches/${matchId}`,
                "POST",
                { message },
            );
            return true;
        } catch (error) {
            logger.error("Failed to send message:", error);
            return false;
        }
    }

    private calculateAge(birthDate: string): number {
        const today = new Date();
        const birth = new Date(birthDate);
        let age = today.getFullYear() - birth.getFullYear();
        const monthDiff = today.getMonth() - birth.getMonth();

        if (
            monthDiff < 0 ||
            (monthDiff === 0 && today.getDate() < birth.getDate())
        ) {
            age--;
        }

        return age;
    }
}
