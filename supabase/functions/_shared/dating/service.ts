import { BumbleAPI } from "../bumble/api.ts";
import { TinderAPI } from "../tinder/api.ts";
import { logger } from "../logger.ts";

export class DatingService {
    private bumbleAPI?: BumbleAPI;
    private tinderAPI?: TinderAPI;

    constructor(credentials: any) {
        if (credentials.bumble) {
            this.bumbleAPI = new BumbleAPI(credentials.bumble);
        }
        if (credentials.tinder) {
            this.tinderAPI = new TinderAPI(credentials.tinder);
        }
    }

    async getAllConversations(platform?: string) {
        const conversations = [];

        if (!platform || platform === "bumble") {
            try {
                if (this.bumbleAPI) {
                    const bumbleConvs = await this.bumbleAPI
                        .getConversationsAll();
                    conversations.push(
                        ...bumbleConvs.map((conv) => ({
                            ...conv,
                            platform: "bumble",
                        })),
                    );
                }
            } catch (error) {
                logger.error("Error fetching Bumble conversations:", error);
            }
        }

        if (!platform || platform === "tinder") {
            try {
                if (this.tinderAPI) {
                    const tinderConvs = await this.tinderAPI.getMatches();
                    conversations.push(
                        ...tinderConvs.map((conv) => ({
                            ...conv,
                            platform: "tinder",
                        })),
                    );
                }
            } catch (error) {
                logger.error("Error fetching Tinder conversations:", error);
            }
        }

        return conversations;
    }

    async getChatHistory(
        platform: string,
        conversationId: string,
        userId: string,
    ) {
        switch (platform) {
            case "bumble":
                if (!this.bumbleAPI) throw new Error("Bumble not configured");
                return await this.bumbleAPI.getChatHistory(
                    conversationId,
                    userId,
                );

            case "tinder":
                if (!this.tinderAPI) throw new Error("Tinder not configured");
                return await this.tinderAPI.getMessages(conversationId, userId);

            default:
                throw new Error("Invalid platform");
        }
    }

    async sendMessage(platform: string, params: any) {
        switch (platform) {
            case "bumble":
                if (!this.bumbleAPI) throw new Error("Bumble not configured");
                return await this.bumbleAPI.sendMessage(params);

            case "tinder":
                if (!this.tinderAPI) throw new Error("Tinder not configured");
                return await this.tinderAPI.sendMessage(
                    params.conversation_id,
                    params.message,
                );

            default:
                throw new Error("Invalid platform");
        }
    }

    async getUnreadConversations(platform: string) {
        const conversations = [];

        if (!platform || platform === "bumble") {
            try {
                if (this.bumbleAPI) {
                    const bumbleConvs = await this.bumbleAPI
                        .getConversationsAwaitingReply();
                    conversations.push(
                        ...bumbleConvs.map((conv) => ({
                            ...conv,
                            platform: "bumble",
                        })),
                    );
                }
            } catch (error) {
                logger.error("Error fetching Bumble conversations:", error);
            }
        }

        if (!platform || platform === "tinder") {
            try {
                if (this.tinderAPI) {
                    const tinderConvs = await this.tinderAPI
                        .getConversationsAwaitingReply();
                    conversations.push(
                        ...tinderConvs.map((conv) => ({
                            ...conv,
                            platform: "tinder",
                        })),
                    );
                }
            } catch (error) {
                logger.error("Error fetching Tinder conversations:", error);
            }
        }

        return conversations;
    }

    private getApiForPlatform(platform: string) {
        switch (platform.toLowerCase()) {
            case "bumble":
                return this.bumbleAPI;
            case "tinder":
                return this.tinderAPI;
            default:
                return null;
        }
    }
}
