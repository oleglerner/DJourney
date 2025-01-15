import {
    BumbleAuth,
    ConversationDetails,
    ConversationWithHistory,
    Message,
} from "./types.ts";
import { logger } from "../logger.ts";
const {
    createHash,
} = await import("node:crypto");

interface SendMessageParams {
    message: string;
    conversation_id: string;
    from_person_id: string;
    to_person_id: string;
}

export class BumbleAPI {
    private static readonly BASE_URL = "https://fr1.bumble.com/mwebapi.phtml";
    private static readonly MAGIC_STRING =
        "whitetelevisionbulbelectionroofhorseflying";
    private cookies: Record<string, string>;
    private baseHeaders: Record<string, string>;
    private currentUserId: string;

    constructor(auth: BumbleAuth) {
        this.cookies = {
            "session_cookie_name": "session",
            "session": auth.cookies.session,
            "HDR-X-User-id": auth.cookies["HDR-X-User-id"],
        };
        this.currentUserId = auth.cookies["HDR-X-User-id"];
        this.baseHeaders = {
            "Accept": "*/*",
            "Accept-Language": "en-US,en;q=0.9",
            "Connection": "keep-alive",
            "Content-Type": "application/json",
            "Origin": "https://fr1.bumble.com",
            "Referer": "https://fr1.bumble.com/app/connections",
            "Sec-Fetch-Dest": "empty",
            "Sec-Fetch-Mode": "cors",
            "Sec-Fetch-Site": "same-origin",
            "User-Agent":
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
            "sec-ch-ua":
                '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"',
            "sec-ch-ua-mobile": "?0",
            "sec-ch-ua-platform": '"macOS"',
            "x-use-session-cookie": "1",
        };
    }

    private async calculatePingback(
        body: Record<string, any>,
    ): Promise<string> {
        logger.debug("Calculating pingback for body:", body);

        // Ensure specific order of keys
        const orderedBody = {
            "$gpb": body["$gpb"],
            "body": body["body"],
            "message_id": body["message_id"],
            "message_type": body["message_type"],
            "version": body["version"],
            "is_background": body["is_background"],
        };

        // Convert to JSON string without sorting keys
        const bodyStr = JSON.stringify(orderedBody)
            .replace('"false"', "false")
            .replace('"true"', "true");

        // Calculate MD5 hash using Deno's crypto API
        const dataToHash = `${bodyStr}${BumbleAPI.MAGIC_STRING}`;
        logger.debug("Data to hash:", dataToHash);

        const hash = createHash("md5");
        hash.update(dataToHash);
        const hashHex = hash.digest("hex");

        logger.debug("Calculated hash:", hashHex);
        return hashHex;
    }

    private async getHeaders(
        body: Record<string, any>,
        messageType?: string,
    ): Promise<Record<string, string>> {
        const headers = { ...this.baseHeaders };
        if (messageType) {
            headers["X-Message-type"] = messageType;
        }

        // Add cookies to headers
        const cookieString = Object.entries(this.cookies)
            .map(([key, value]) => `${key}=${value}`)
            .join("; ");
        headers["Cookie"] = cookieString;

        headers["X-Pingback"] = await this.calculatePingback(body);
        return headers;
    }

    private async makeRequest(
        endpoint: string,
        body: Record<string, any>,
        messageType?: string,
    ): Promise<any> {
        const url = `${BumbleAPI.BASE_URL}?${endpoint}`;
        const headers = await this.getHeaders(body, messageType);

        logger.log(`Making request to ${endpoint}`);
        logger.debug("URL:", url);
        logger.debug("Headers:", headers);
        logger.debug("Body:", body);

        try {
            const response = await fetch(url, {
                method: "POST",
                headers,
                body: JSON.stringify(body),
                credentials: "include",
            });

            logger.debug("Response status:", response.status);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            logger.debug("Response data:", JSON.stringify(data, null, 2));
            return data;
        } catch (error) {
            logger.error("Request failed:", error);
            return null;
        }
    }

    async getChatHistory(
        chatInstanceId: string,
        userId: string,
        messageCount = 50,
    ): Promise<Message[]> {
        logger.log(
            `\nFetching chat history for ${chatInstanceId} (${messageCount} messages)`,
        );
        const body = {
            "$gpb": "badoo.bma.BadooMessage",
            "body": [
                {
                    "message_type": 102,
                    "server_open_chat": {
                        "user_field_filter": {
                            "projection": [
                                200,
                                210,
                                340,
                                230,
                                640,
                                580,
                                300,
                                860,
                                280,
                                590,
                                591,
                                250,
                                700,
                                762,
                                592,
                                880,
                                582,
                                930,
                                585,
                                583,
                                305,
                                330,
                                763,
                                1423,
                                584,
                                1262,
                                911,
                                912,
                            ],
                            "request_albums": [
                                {
                                    "count": 10,
                                    "offset": 1,
                                    "album_type": 2,
                                    "photo_request": {
                                        "return_preview_url": true,
                                        "return_large_url": true,
                                    },
                                },
                            ],
                        },
                        "chat_instance_id": chatInstanceId,
                        "message_count": messageCount,
                    },
                },
            ],
            "message_id": 64,
            "message_type": 102,
            "version": 1,
            "is_background": false,
        };

        const data = await this.makeRequest("SERVER_OPEN_CHAT", body, "102");
        if (!data) return [];

        const messages = this.translateChatHistory(data);
        logger.log("Translated messages:", JSON.stringify(messages, null, 2));
        return messages;
    }

    private translateChatHistory(responseData: any): Message[] {
        try {
            const chatData = responseData.body?.[0]?.client_open_chat;
            if (!chatData) return [];

            const messagesData = chatData.chat_messages ?? [];
            const userId = chatData.chat_user?.user_id;

            return messagesData.map((msg: any) => ({
                id: msg.uid ?? "",
                text: msg.mssg ?? "",
                sender_id: msg.from_person_id ?? "",
                timestamp: new Date(msg.created_at * 1000),
                is_sender: msg.from_person_id !== userId,
            }));
        } catch (error) {
            logger.error("Error translating chat history:", error);
            return [];
        }
    }

    async getConversations(): Promise<Record<string, any>> {
        logger.log("\nFetching conversations...");
        const body = {
            "$gpb": "badoo.bma.BadooMessage",
            "body": [
                {
                    "message_type": 245,
                    "server_get_user_list": {
                        "user_field_filter": {
                            "projection": [
                                200,
                                210,
                                340,
                                230,
                                640,
                                580,
                                300,
                                860,
                                280,
                                590,
                                591,
                                250,
                                700,
                                762,
                                592,
                                880,
                                582,
                                930,
                                585,
                                583,
                                305,
                                330,
                                763,
                                1423,
                                584,
                                1262,
                                911,
                                912,
                            ],
                        },
                        "preferred_count": 30,
                        "folder_id": 0,
                    },
                },
            ],
            "message_id": 28,
            "message_type": 245,
            "version": 1,
            "is_background": false,
        };

        const data = await this.makeRequest(
            "SERVER_GET_USER_LIST",
            body,
            "245",
        );
        logger.log("Conversations data:", JSON.stringify(data, null, 2));
        return data.body?.[0]?.client_user_list ?? {};
    }

    async getConversationsAll(): Promise<ConversationDetails[]> {
        logger.log("\nFetching all conversations...");
        const conversations = await this.getConversations();

        const sections = conversations.section ?? [];
        logger.log("Found sections:", sections.length);

        let totalUsers = 0;
        const allConversations: ConversationDetails[] = [];

        for (const section of sections) {
            const users = section.users ?? [];
            totalUsers += users.length;
            allConversations.push(...users);
        }

        logger.log(`Found ${totalUsers} total conversations`);
        return allConversations;
    }

    async getConversationsAwaitingReply(): Promise<ConversationDetails[]> {
        logger.log("\nFetching conversations awaiting reply...");
        const conversations = await this.getConversations();

        const sections = conversations.section ?? [];
        logger.log("Found sections:", sections.length);

        let totalUsers = 0;
        let awaitingUsers = 0;
        const awaitingReply: ConversationDetails[] = [];

        for (const section of sections) {
            const users = section.users ?? [];
            totalUsers += users.length;

            const filtered = users.filter((user) =>
                [0, 2].includes(user.connection_status_indicator)
            );
            awaitingUsers += filtered.length;
            awaitingReply.push(
                ...filtered.map((i) => ({ ...i, id: i.user_id })),
            );
        }

        logger.log(
            `Found ${awaitingUsers} conversations awaiting reply out of ${totalUsers} total users`,
        );
        return awaitingReply;
    }

    async sendMessage(
        { message, from_person_id, conversation_id, to_person_id }:
            SendMessageParams,
    ): Promise<boolean> {
        logger.log(`\nSending message to ${to_person_id}`);

        const body = {
            "$gpb": "badoo.bma.BadooMessage",
            "body": [
                {
                    "message_type": 104,
                    "chat_message": {
                        "mssg": message,
                        "message_type": 1,
                        "uid": conversation_id,
                        "from_person_id": this.currentUserId,
                        "to_person_id": to_person_id,
                        "read": false,
                    },
                },
            ],
            "message_id": Math.floor(Math.random() * 1000), // Random message ID
            "message_type": 104,
            "version": 1,
            "is_background": false,
        };

        const data = await this.makeRequest(
            "SERVER_SEND_CHAT_MESSAGE",
            body,
            "104",
        );

        if (!data) {
            logger.error("Failed to send message");
            return false;
        }

        logger.log("Message sent successfully");
        return true;
    }
}
