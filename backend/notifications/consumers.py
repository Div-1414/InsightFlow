import json
from channels.generic.websocket import AsyncWebsocketConsumer

class NotificationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.user = self.scope.get("user")
        
        if not self.user or not self.user.is_authenticated:
            await self.close()
            return
            
        # Add to personal user group
        self.user_group_name = f"user_{self.user.id}"
        await self.channel_layer.group_add(
            self.user_group_name,
            self.channel_name
        )
        
        # Add to company group if applicable
        if hasattr(self.user, 'company_id') and self.user.company_id:
            self.company_group_name = f"company_{self.user.company_id}"
            await self.channel_layer.group_add(
                self.company_group_name,
                self.channel_name
            )
            
        # Add to platform owners group if applicable
        if hasattr(self.user, 'is_platform_owner') and self.user.is_platform_owner:
            await self.channel_layer.group_add(
                "platform_owners",
                self.channel_name
            )

        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, 'user_group_name'):
            await self.channel_layer.group_discard(
                self.user_group_name,
                self.channel_name
            )
        if hasattr(self, 'company_group_name'):
            await self.channel_layer.group_discard(
                self.company_group_name,
                self.channel_name
            )
        if hasattr(self.user, 'is_platform_owner') and self.user.is_platform_owner:
            await self.channel_layer.group_discard(
                "platform_owners",
                self.channel_name
            )

    async def notification_message(self, event):
        """
        Called when a message is sent to the group.
        """
        message = event['message']

        # Send message to WebSocket
        await self.send(text_data=json.dumps({
            'type': 'notification',
            'data': message
        }))
