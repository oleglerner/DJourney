import httpx
import json
import argparse
import hashlib
from typing import Dict, Any, Tuple, List
from dataclasses import dataclass
from datetime import datetime

@dataclass
class Message:
    id: str
    text: str
    sender_id: str
    timestamp: datetime
    is_sender: bool

class BumbleTranslator:
    @staticmethod
    def translate_chat_history(response_data: Dict) -> List[Message]:
        """Translate Bumble chat history response to a list of messages"""
        try:
            chat_data = response_data.get('body', [{}])[0].get('client_open_chat', {})
            if not chat_data:
                return []

            messages_data = chat_data.get('chat_messages', [])
            user_id = chat_data.get('chat_user', {}).get('user_id')
            
            messages = []
            for msg in messages_data:
                message = Message(
                    id=msg.get('uid', ''),
                    text=msg.get('mssg', ''),
                    sender_id=msg.get('from_person_id', ''),
                    timestamp=datetime.fromtimestamp(msg.get('created_at', 0)),
                    is_sender=msg.get('from_person_id') != user_id
                )
                messages.append(message)
            
            return messages
            
        except Exception as e:
            print(f"Error translating chat history: {e}")
            return []

class BumbleAPI:
    BASE_URL = 'https://fr1.bumble.com/mwebapi.phtml'
    MAGIC_STRING = 'whitetelevisionbulbelectionroofhorseflying'
    
    def __init__(self, cookies: Dict[str, str]):
        self.cookies = {
            'session_cookie_name': 'session',
            'session': cookies['session'],
            'HDR-X-User-id': cookies['HDR-X-User-id']
        }
        
        # Base headers that don't change
        self.base_headers = {
            'Accept': '*/*',
            'Accept-Language': 'en-US,en;q=0.9',
            'Connection': 'keep-alive',
            'Content-Type': 'application/json',
            'Origin': 'https://fr1.bumble.com',
            'Referer': 'https://fr1.bumble.com/app/connections',
            'Sec-Fetch-Dest': 'empty',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Site': 'same-origin',
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
            'sec-ch-ua': '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"',
            'sec-ch-ua-mobile': '?0',
            'sec-ch-ua-platform': '"macOS"',
            'x-use-session-cookie': '1'
        }
        
        self.translator = BumbleTranslator()

    def _calculate_pingback(self, body: Dict[str, Any]) -> str:
        """Calculate X-Pingback value for a request"""
        # First, ensure specific order of keys at root level
        ordered_body = {
            "$gpb": body["$gpb"],
            "body": body["body"],
            "message_id": body["message_id"],
            "message_type": body["message_type"],
            "version": body["version"],
            "is_background": body["is_background"]  # Keep as boolean
        }
        
        # Convert to JSON string without sorting keys (maintain order)
        body_str = json.dumps(ordered_body, 
                            separators=(',', ':'),
                            ensure_ascii=False).replace('"false"', 'false').replace('"true"', 'true')
        
        # Concatenate with magic string
        data_to_hash = f"{body_str}{self.MAGIC_STRING}"
        print(f"Data to hash: {data_to_hash}")
        
        # Calculate MD5 hash
        return hashlib.md5(data_to_hash.encode('utf-8')).hexdigest()

    def _get_headers(self, body: Dict[str, Any], message_type: str = None) -> Dict[str, str]:
        """Get headers with dynamic message type and calculated pingback"""
        headers = self.base_headers.copy()
        if message_type:
            headers['X-Message-type'] = message_type
        # Calculate and add pingback
        headers['X-Pingback'] = self._calculate_pingback(body)
        return headers

    def _make_request(self, endpoint: str, body: Dict[str, Any] = None, message_type: str = None) -> Tuple[bool, Dict]:
        """Make a request to Bumble API"""
        try:
            url = f"{self.BASE_URL}?{endpoint}"
            headers = self._get_headers(body, message_type)
            
            print(f"\nMaking request to {endpoint}")
            print("Calculated Pingback:", headers.get('X-Pingback'))
            
            response = httpx.post(
                url,
                headers=headers,
                cookies=self.cookies,
                json=body,
                verify=True
            )
            
            try:
                data = response.json()
                return True, data
            except json.JSONDecodeError:
                print(f"Failed to parse JSON response: {response.text}")
                return False, {}
                
        except httpx.RequestError as e:
            print(f"\nRequest failed: {str(e)}")
            return False, {}

    def get_conversations(self) -> Dict:
        """Get user's conversations"""
        body = {
            "$gpb": "badoo.bma.BadooMessage",
            "body": [
                {
                    "message_type": 245,
                    "server_get_user_list": {
                        "user_field_filter": {
                            "projection": [
                                200, 210, 340, 230, 640, 580, 300, 860, 280,
                                590, 591, 250, 700, 762, 592, 880, 582, 930,
                                585, 583, 305, 330, 763, 1423, 584, 1262, 911, 912
                            ]
                        },
                        "preferred_count": 30,
                        "folder_id": 0
                    }
                }
            ],
            "message_id": 28,
            "message_type": 245,
            "version": 1,
            "is_background": False
        }
        
        success, data = self._make_request('SERVER_GET_USER_LIST', body, message_type='245')
        if not success:
            return {}
            
        # Return the client_user_list which contains sections
        return data.get('body', [{}])[0].get('client_user_list', {})

    def get_chat_history(self, chat_instance_id: str, message_count: int = 50) -> List[Message]:
        """Get chat history for a specific conversation"""
        body = {
        "$gpb": "badoo.bma.BadooMessage",
        "body": [
            {
                "message_type": 102,
                "server_open_chat": {
                    "user_field_filter": {
                        "projection": [
                            200, 210, 340, 230, 640, 580, 300, 860, 280, 590, 591, 250, 700, 762, 592,
                            880, 582, 930, 585, 583, 305, 330, 763, 1423, 584, 1262, 911, 912
                        ],
                        "request_albums": [
                            {
                                "count": 10,
                                "offset": 1,
                                "album_type": 2,
                                "photo_request": {
                                    "return_preview_url": True,
                                    "return_large_url": True
                                }
                            }
                        ]
                    },
                    "chat_instance_id": chat_instance_id,
                    "message_count": message_count
                }
            }
        ],
        "message_id": 64,
        "message_type": 102,
        "version": 1,
        "is_background": False
    }
        
        success, data = self._make_request('SERVER_OPEN_CHAT', body, message_type='102')
        if not success:
            return []
            
        return self.translator.translate_chat_history(data)

    def get_conversations_awaiting_reply(self) -> List[Dict]:
        """Get all conversations that are awaiting a reply (connection_status_indicator = 2)"""
        conversations = self.get_conversations()
        awaiting_reply = []
        
        # Get sections from the response
        sections = conversations.get('section', [])
        
        # Process each section
        for section in sections:
            # Get users from the section
            users = section.get('users', [])
            
            # Filter users where connection_status_indicator = 2
            awaiting_reply.extend([
                user for user in users 
                if user.get('connection_status_indicator') == 2
            ])
        
        return awaiting_reply

    def get_all_awaiting_conversations_history(self) -> List[Tuple[Dict, List[Message]]]:
        """Get all conversations awaiting reply along with their chat histories"""
        # First get all conversations awaiting reply
        awaiting = self.get_conversations_awaiting_reply()
        conversations_with_history = []
        
        # For each awaiting conversation, fetch its chat history
        for conv in awaiting:
            chat_id = conv.get('user_id', '')
            if chat_id:
                history = self.get_chat_history(chat_id)
                conversations_with_history.append((conv, history))
                
        return conversations_with_history

def load_auth_data(file_path: str) -> Tuple[Dict, Dict]:
    """Load authentication data from JSON file"""
    try:
        with open(file_path, 'r') as f:
            data = json.load(f)
            return data.get('headers', {}), data.get('cookies', {})
    except FileNotFoundError:
        print(f"File not found: {file_path}")
        return {}, {}
    except json.JSONDecodeError as e:
        print(f"Error parsing JSON file: {e}")
        return {}, {}

def print_conversation_details(conversation: Dict, messages: List[Message]):
    """Print formatted conversation details and messages"""
    # Print conversation details
    name = conversation.get('name', 'Unknown')
    chat_id = conversation.get('user_id', '')
    section_type = "New Match" if conversation.get('is_new_match') else "Ongoing Conversation"
    last_message = conversation.get('display_message', 'No messages')
    
    print("\n" + "="*50)
    print(f"Conversation with {name} ({section_type})")
    print(f"Chat ID: {chat_id}")
    print(f"Last message: {last_message}")
    
    # Print profile details if available
    age = conversation.get('age')
    if age:
        print(f"Age: {age}")
    
    location = conversation.get('location', {}).get('display_location')
    if location:
        print(f"Location: {location}")
        
    about = conversation.get('profile_fields', {}).get('about')
    if about:
        print(f"\nAbout: {about}")
    
    # Print message history
    if messages:
        print("\nMessage History:")
        print("-" * 50)
        for msg in messages:
            timestamp = msg.timestamp.strftime("%Y-%m-%d %H:%M:%S")
            sender = "You" if msg.is_sender else "Them"
            print(f"[{timestamp}] {sender}: {msg.text}")
    else:
        print("\nNo message history available")
    
    print("=" * 50)

def main():
    parser = argparse.ArgumentParser(description='Test Bumble API endpoints')
    parser.add_argument('auth_file', help='Path to JSON file containing headers and cookies')
    parser.add_argument('--conversations', action='store_true', help='Get conversations')
    parser.add_argument('--awaiting-reply', action='store_true', help='Get conversations awaiting reply')
    parser.add_argument('--chat', help='Get chat history for specific chat_instance_id')
    parser.add_argument('--messages', type=int, default=50, help='Number of messages to fetch')
    parser.add_argument('--all-awaiting', action='store_true', help='Get all awaiting conversations with history')
    args = parser.parse_args()
    
    headers, cookies = load_auth_data(args.auth_file)
    if not headers or not cookies:
        print("No valid authentication data found")
        return
    
    bumble = BumbleAPI(cookies)
    
    if args.conversations:
        print("\nFetching conversations...")
        conversations = bumble.get_conversations()
        if conversations:
            print("\nConversations retrieved successfully!")
            print(json.dumps(conversations, indent=2))

    if args.awaiting_reply:
        print("\nFetching conversations awaiting reply...")
        awaiting = bumble.get_conversations_awaiting_reply()
        if awaiting:
            print("\nFound conversations awaiting reply:")
            for conv in awaiting:
                name = conv.get('name', 'Unknown')
                chat_id = conv.get('user_id', '')
                section_type = "New Match" if conv.get('is_new_match') else "Ongoing Conversation"
                last_message = conv.get('display_message', 'No messages')
                print(f"- {name} ({section_type})")
                print(f"  Chat ID: {chat_id}")
                print(f"  Last message: {last_message}")
                print()
        else:
            print("No conversations awaiting reply")

    if args.chat:
        print(f"\nFetching chat history for {args.chat}...")
        messages = bumble.get_chat_history(args.chat, args.messages)
        if messages:
            print("\nChat history retrieved successfully!")
            for msg in messages:
                print(f"[{'You' if msg.is_sender else 'Them'}] {msg.timestamp}: {msg.text}")

    if args.all_awaiting:
        print("\nFetching all awaiting conversations with history...")
        conversations = bumble.get_all_awaiting_conversations_history()
        if conversations:
            print(f"\nFound {len(conversations)} conversations awaiting reply:")
            for conv, history in conversations:
                print_conversation_details(conv, history)
        else:
            print("No conversations awaiting reply")

def test():
    url = "https://fr1.bumble.com/mwebapi.phtml?SERVER_OPEN_CHAT"

    # Define headers
    headers = {
        "Accept": "*/*",
        "Accept-Language": "en-US,en;q=0.9",
        "Connection": "keep-alive",
        "Content-Type": "application/json",
        "Origin": "https://fr1.bumble.com",
        "Referer": "https://fr1.bumble.com/app/connections",
        "Sec-Fetch-Dest": "empty",
        "Sec-Fetch-Mode": "cors",
        "Sec-Fetch-Site": "same-origin",
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
        "X-Message-type": "102",
        "X-Pingback": "7640007edc92d02ee683d81a4c880dcc",
        "sec-ch-ua": '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"',
        "sec-ch-ua-mobile": "?0",
        "sec-ch-ua-platform": '"macOS"',
        "x-use-session-cookie": "1",
    }

    # Define cookies
    cookies = {
        "session_cookie_name": "session",
        # "device_id": "19e276ee-76ee-eed1-d10d-0d4019abfaa6",
        # "first_web_visit_id": "acce9d395c0fc5398c4256fc1759901c14fbd2d3",
        "HDR-X-User-id": "zAhMACTc2MDc0ODU0NQAguumBScFCQr7pVtpLb_2aDqjZUhLDQ_xLFDYetIs4oOM",
        "session": "s6:80:DVGpu0Q0Q5xMdbAdAJHa1AmQP3Uw7V2y38gDqyqS",
    }

    # Define the JSON payload
    payload = {
        "$gpb": "badoo.bma.BadooMessage",
        "body": [
            {
                "message_type": 102,
                "server_open_chat": {
                    "user_field_filter": {
                        "projection": [
                            200, 210, 340, 230, 640, 580, 300, 860, 280, 590, 591, 250, 700, 762, 592,
                            880, 582, 930, 585, 583, 305, 330, 763, 1423, 584, 1262, 911, 912
                        ],
                        "request_albums": [
                            {
                                "count": 10,
                                "offset": 1,
                                "album_type": 2,
                                "photo_request": {
                                    "return_preview_url": True,
                                    "return_large_url": True
                                }
                            }
                        ]
                    },
                    "chat_instance_id": "zAhMACjIwNzI4MzUzOTMIARpYLQAAAAAgi32FnID-cFCvPxMXYehF4Rmy0d4iRtrFUZcf_hAHvyc",
                    "message_count": 50
                }
            }
        ],
        "message_id": 64,
        "message_type": 102,
        "version": 1,
        "is_background": False
    }

    ba = BumbleAPI(cookies)
    print(ba._calculate_pingback(payload))
    # Make the POST request using httpx
    response = httpx.post(url, headers=headers, json=payload, cookies=cookies)

    # Output the response
    print("Status Code:", response.status_code)
    print("Response Body:", response.text)


if __name__ == "__main__":
    # test()
    main()