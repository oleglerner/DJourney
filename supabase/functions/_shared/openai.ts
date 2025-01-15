import OpenAI from "https://deno.land/x/openai@v4.24.0/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

function formatConversationHistory(messages: any[]): string {
    return messages
        .map((msg) => {
            const prefix = msg.is_sender ? "me" : "them";
            return `${prefix}: ${msg.text}`;
        })
        .join("\n");
}

async function getSystemPrompt(supabase: any): Promise<string> {
    try {
        const { data, error } = await supabase
            .from('prompts')
            .select('content')
            .eq('name', 'dating_conversation')
            .eq('is_active', true)
            .order('version', { ascending: false })
            .limit(1)
            .single();

        if (error) throw error;
        return data.content;
    } catch (error) {
        console.error('Error fetching system prompt:', error);
        throw new Error('Failed to fetch system prompt');
    }
}

export async function generateResponse(
    messages: any[],
    language: string = "en",
) {
    const configuration = {
        apiKey: Deno.env.get("OPENAI_API_KEY") ?? "",
    };

    const supabase = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    );

    const openai = new OpenAI(configuration);
    const sortedMessages = [...messages].sort(
        (a, b) =>
            new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    );
    const formattedHistory = formatConversationHistory(sortedMessages);

    try {
        const systemPrompt = await getSystemPrompt(supabase);

        const completion = await openai.chat.completions.create({
            model: "gpt-4",
            messages: [
                {
                    role: "system",
                    content: systemPrompt,
                },
                {
                    role: "user",
                    content:
                        `Here's the conversation history:\n${formattedHistory}\n\nGenerate a response in ${language} to continue the conversation.`,
                },
            ],
        });

        return completion.choices[0]?.message?.content ||
            "Sorry, I couldn't generate a response.";
    } catch (error) {
        console.error("OpenAI API error:", error);
        throw new Error("Failed to generate response");
    }
}
