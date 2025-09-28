// Chat Application
class ChatApp {
    constructor() {
        this.socket = null;
        this.currentUser = null;
        this.currentPod = null;
        this.typingUsers = new Set();
        this.typingTimeout = null;
        this.dashboard = null;
        
        this.initializeElements();
        this.bindEvents();
        this.showScreen('authScreen');
    }

    initializeElements() {
        // Screens
        this.authScreen = document.getElementById('authScreen');
        this.chatScreen = document.getElementById('chatScreen');

        // Chat elements
        this.currentUsername = document.getElementById('currentUsername');
        this.logoutBtn = document.getElementById('logoutBtn');
        this.podsList = document.getElementById('podsList');
        this.onlineUsersList = document.getElementById('onlineUsersList');
        this.createPodBtn = document.getElementById('createPodBtn');

        // Chat area elements
        this.welcomeScreen = document.getElementById('welcomeScreen');
        this.joinPodScreen = document.getElementById('joinPodScreen');
        this.chatArea = document.getElementById('chatArea');
        this.currentPodName = document.getElementById('currentPodName');
        this.memberCount = document.getElementById('memberCount');
        this.messagesContainer = document.getElementById('messagesContainer');
        this.typingIndicator = document.getElementById('typingIndicator');
        this.messageInput = document.getElementById('messageInput');
        this.sendBtn = document.getElementById('sendBtn');
        this.imageUploadBtn = document.getElementById('imageUploadBtn');
        this.imageInput = document.getElementById('imageInput');

        // Join pod screen elements
        this.joinPodTitle = document.getElementById('joinPodTitle');
        this.joinPodDescription = document.getElementById('joinPodDescription');
        this.previewPodName = document.getElementById('previewPodName');
        this.previewMemberCount = document.getElementById('previewMemberCount');
        this.previewMemberCountText = document.getElementById('previewMemberCountText');
        this.previewCreator = document.getElementById('previewCreator');
        this.previewCreatorName = document.getElementById('previewCreatorName');
        this.previewPodDescription = document.getElementById('previewPodDescription');
        this.joinPodBtn = document.getElementById('joinPodBtn');
        this.cancelJoinBtn = document.getElementById('cancelJoinBtn');

        // Modal elements
        this.createPodModal = document.getElementById('createPodModal');
        this.createPodForm = document.getElementById('createPodForm');
        this.closePodModal = document.getElementById('closePodModal');
        this.cancelPodBtn = document.getElementById('cancelPodBtn');

        // Loading and toast elements
        this.loadingOverlay = document.getElementById('loadingOverlay');
        this.toastContainer = document.getElementById('toastContainer');
    }

    bindEvents() {
        // Logout event
        this.logoutBtn.addEventListener('click', () => this.handleLogout());
        
        // Welcome screen events
        const welcomeCreatePod = document.getElementById('welcomeCreatePod');
        const welcomeJoinPod = document.getElementById('welcomeJoinPod');
        if (welcomeCreatePod) {
            welcomeCreatePod.addEventListener('click', () => this.showCreatePodModal());
        }
        if (welcomeJoinPod) {
            welcomeJoinPod.addEventListener('click', () => this.showBrowsePodsModal());
        }
        
        // Pod creation events
        this.createPodBtn.addEventListener('click', () => this.showCreatePodModal());
        this.createPodForm.addEventListener('submit', (e) => this.handleCreatePod(e));
        this.closePodModal.addEventListener('click', () => this.hideCreatePodModal());
        this.cancelPodBtn.addEventListener('click', () => this.hideCreatePodModal());
        
        // Message events
        this.messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendMessage();
            } else {
                this.handleTyping();
            }
        });
        
        this.messageInput.addEventListener('input', () => this.handleTyping());
        this.sendBtn.addEventListener('click', () => this.sendMessage());
        
        // Image upload events
        this.imageUploadBtn.addEventListener('click', () => this.imageInput.click());
        this.imageInput.addEventListener('change', (e) => this.handleImageUpload(e));
        
        // Modal close on outside click
        this.createPodModal.addEventListener('click', (e) => {
            if (e.target === this.createPodModal) {
                this.hideCreatePodModal();
            }
        });

        // Join pod screen events
        if (this.joinPodBtn) {
            this.joinPodBtn.addEventListener('click', () => this.handleJoinPodConfirm());
        }
        if (this.cancelJoinBtn) {
            this.cancelJoinBtn.addEventListener('click', () => this.hideJoinPodScreen());
        }
    }

    // Authentication success callback
    onAuthSuccess(user) {
        this.currentUser = user;
        this.currentUsername.textContent = user.displayName || user.username;
        this.initializeSocket();
        this.showScreen('chatScreen');
        this.loadPods();
        this.loadOnlineUsers();
        
        // Initialize community dashboard
        if (window.CommunityDashboard && !this.dashboard) {
            this.dashboard = new CommunityDashboard(this);
        }
    }

    // Logout callback
    onLogout() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
        this.currentUser = null;
        this.currentPod = null;
        this.dashboard = null;
        this.showScreen('authScreen');
    }

    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById(screenId).classList.add('active');
    }

    showLoading() {
        this.loadingOverlay.classList.add('active');
    }

    hideLoading() {
        this.loadingOverlay.classList.remove('active');
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        this.toastContainer.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 4000);
    }

    initializeSocket() {
        // Step 2: Connect to Socket.io server
        this.socket = io();
        
        // Connection status elements
        this.connectionStatus = document.getElementById('connectionStatus');
        this.connectionText = document.getElementById('connectionText');

        this.socket.on('connect', () => {
            console.log('Connected to server');
            this.updateConnectionStatus('connected', 'Connected');
            setTimeout(() => {
                if (this.connectionStatus) {
                    this.connectionStatus.style.display = 'none';
                }
            }, 2000);
        });

        this.socket.on('disconnect', () => {
            console.log('Disconnected from server');
            this.updateConnectionStatus('disconnected', 'Disconnected');
            this.showToast('Connection lost. Trying to reconnect...', 'warning');
        });

        this.socket.on('reconnect_attempt', () => {
            this.updateConnectionStatus('reconnecting', 'Reconnecting...');
        });

        // Step 2: Receiving messages - Real-time message handling
        this.socket.on('newMessage', (message) => {
            console.log('New message received:', message);
            // Instantly append the new message to the chat window DOM and scroll to the bottom
            this.addMessage(message);
        });

        // Handle message errors
        this.socket.on('messageError', (data) => {
            console.error('Message error:', data.error);
            this.showToast(data.error || 'Failed to send message', 'error');
        });

        this.socket.on('userJoined', (data) => {
            this.addSystemMessage(data.message);
            this.loadOnlineUsers();
        });

        this.socket.on('userLeft', (data) => {
            this.addSystemMessage(data.message);
            this.loadOnlineUsers();
        });

        this.socket.on('userTyping', (data) => {
            this.handleTypingIndicator(data);
        });

        // Listen for new pod creation events
        this.socket.on('newPodCreated', (data) => {
            if (data.success) {
                console.log('New pod created:', data.pod.name);
                // Refresh pods list to show the new pod
                this.loadPods();
                // Show notification (but not to the creator)
                if (this.currentUser && data.pod.creator.username !== this.currentUser.username) {
                    this.showToast(`New pod "${data.pod.name}" created by ${data.pod.creator.username}! 🎉`, 'info');
                }
            }
        });

        // Listen for online users updates
        this.socket.on('updateOnlineUsers', (usersList) => {
            this.updateOnlineUsersList(usersList);
        });

        // Handle message confirmations
        this.socket.on('messageConfirmed', (data) => {
            console.log('Message stored in MongoDB:', data);
            // Optional: Show a subtle confirmation indicator
            this.showMessageConfirmation(data.messageId);
        });

        this.socket.on('connect_error', (error) => {
            console.error('Connection error:', error);
            this.updateConnectionStatus('disconnected', 'Connection Error');
            this.showToast('Connection error', 'error');
        });

        // Handle reconnection
        this.socket.on('reconnect', () => {
            console.log('Reconnected to server');
            this.updateConnectionStatus('connected', 'Reconnected');
            this.showToast('Reconnected successfully!', 'success');
            
            // Re-join current pod if user was in one
            if (this.currentPod) {
                console.log(`Re-joining pod: ${this.currentPod._id}`);
                this.socket.emit('joinPod', this.currentPod._id);
                this.socket.emit('join', {
                    username: this.currentUser.username,
                    podId: this.currentPod._id
                });
            }
            
            setTimeout(() => {
                if (this.connectionStatus) {
                    this.connectionStatus.style.display = 'none';
                }
            }, 3000);
        });
    }

    updateConnectionStatus(status, text) {
        if (!this.connectionStatus || !this.connectionText) return;
        
        this.connectionStatus.style.display = 'block';
        this.connectionStatus.className = `connection-status ${status}`;
        this.connectionText.textContent = text;
    }

    async loadPods() {
        try {
            const response = await fetch('/api/pods');
            const data = await response.json();

            if (data.success) {
                this.renderPods(data.pods);
            }
        } catch (error) {
            console.error('Error loading pods:', error);
        }
    }

    renderPods(pods) {
        this.podsList.innerHTML = '';

        if (pods.length === 0) {
            this.podsList.innerHTML = '<p class="empty-state">No pods available. Create one!</p>';
            return;
        }

        pods.forEach(pod => {
            const podElement = document.createElement('div');
            podElement.className = 'pod-item';
            podElement.dataset.podId = pod._id;

            podElement.innerHTML = `
                <div class="pod-name">${this.escapeHtml(pod.name)}</div>
                <div class="pod-meta">
                    <span><i class="fas fa-users"></i> ${pod.memberCount || pod.members.length}</span>
                    <span><i class="fas fa-user"></i> ${this.escapeHtml(pod.creator.username)}</span>
                </div>
            `;

            podElement.addEventListener('click', () => {
                const isAlreadyMember = pod.members && pod.members.some(member =>
                    (member.user && member.user.username === this.currentUser.username) ||
                    (typeof member.user === 'string' && member.user === this.currentUser._id)
                );

                if (isAlreadyMember) {
                    this.joinPod(pod);
                } else {
                    this.showJoinPodScreen(pod);
                }
            });
            this.podsList.appendChild(podElement);
        });
    }

    async loadOnlineUsers() {
        try {
            const response = await fetch('/api/users/online');
            const data = await response.json();

            if (data.success) {
                this.renderOnlineUsers(data.users);
            }
        } catch (error) {
            console.error('Error loading online users:', error);
        }
    }

    renderOnlineUsers(users) {
        this.onlineUsersList.innerHTML = '';
        
        users.forEach(user => {
            if (user.username === this.currentUser.username) return;
            
            const userElement = document.createElement('div');
            userElement.className = 'user-item';
            
            userElement.innerHTML = `
                <div class="user-avatar">${user.username.charAt(0).toUpperCase()}</div>
                <span class="username">${this.escapeHtml(user.username)}</span>
                <div class="online-indicator"></div>
            `;
            
            this.onlineUsersList.appendChild(userElement);
        });
    }

    async joinPod(pod) {
        if (this.currentPod && this.currentPod._id === pod._id) return;

        // Check authentication
        if (!this.currentUser) {
            this.showToast('Please login first', 'error');
            return;
        }

        if (!this.currentUser.username) {
            this.showToast('User authentication error. Please login again.', 'error');
            console.error('Current user missing username:', this.currentUser);
            return;
        }

        // Check if user is already a member of this pod
        const isAlreadyMember = pod.members && pod.members.some(member =>
            (member.user && member.user.username === this.currentUser.username) ||
            (typeof member.user === 'string' && member.user === this.currentUser._id)
        );

        if (isAlreadyMember) {
            console.log('User already member of pod, entering chat directly');
            // User is already a member, just enter the chat room
            this.enterChatRoom(pod);
            return;
        }

        // User is not a member, show the join screen
        this.showJoinPodScreen(pod);
    }

    enterChatRoom(pod) {
        console.log('Entering chat room for pod:', pod.name);
        
        this.currentPod = pod;
        this.updateActivePod(pod._id);
        this.showChatArea();
        
        // Step 2: Joining - On entering the chat
        console.log(`Joining pod: ${pod._id}`);
        this.socket.emit('joinPod', pod._id); // Subscribe to specific Socket.io room
        
        // Also emit the legacy join event for user presence
        this.socket.emit('join', {
            username: this.currentUser.username,
            podId: pod._id
        });
        
        // Load message history after joining
        this.loadMessages(pod._id);
        
        this.currentPodName.textContent = pod.name;
        this.memberCount.textContent = `${pod.members?.length || 0} members`;
        this.messageInput.focus();
    }

    updateActivePod(podId) {
        document.querySelectorAll('.pod-item').forEach(item => {
            item.classList.remove('active');
        });
        
        const activePod = document.querySelector(`[data-pod-id="${podId}"]`);
        if (activePod) {
            activePod.classList.add('active');
        }
    }

    showChatArea() {
        this.welcomeScreen.classList.remove('active');
        this.chatArea.classList.add('active');
    }

    showJoinPodScreen(pod) {
        // Populate preview elements
        this.previewPodName.textContent = this.escapeHtml(pod.name);
        this.previewMemberCount.textContent = pod.memberCount || pod.members?.length || 0;
        this.previewMemberCountText.textContent = (pod.memberCount || pod.members?.length || 0) === 1 ? 'member' : 'members';
        this.previewCreatorName.textContent = this.escapeHtml(pod.creator?.username || 'Unknown');
        this.previewPodDescription.textContent = this.escapeHtml(pod.description || 'No description available');

        // Store pod data for confirmation
        this.pendingPod = pod;

        // Show the join pod screen
        this.welcomeScreen.classList.remove('active');
        this.joinPodScreen.classList.add('active');
    }

    hideJoinPodScreen() {
        this.joinPodScreen.classList.remove('active');
        this.welcomeScreen.classList.add('active');
        this.pendingPod = null;
    }

    async loadMessages(podId) {
        try {
            // Show loading state
            this.messagesContainer.innerHTML = '<div class="loading-messages">Loading messages...</div>';
            
            // Fetch latest messages for initial load
            const response = await fetch(`/api/messages/${podId}/latest?limit=50`);
            const data = await response.json();

            if (data.success) {
                // Clear loading state
                this.messagesContainer.innerHTML = '';
                
                // Display messages in chronological order
                data.messages.forEach(message => this.addMessage(message, false));
                
                // Show load more button if there are more messages
                if (data.pagination.hasMore) {
                    this.showLoadMoreButton(podId, data.messages[0].createdAt);
                }
                
                // Scroll to bottom to show latest messages
                this.scrollToBottom();
                
                // Add a subtle indicator for message count
                if (data.messages.length > 0) {
                    this.showMessageInfo(data.pagination.totalMessages, data.messages.length);
                }
            } else {
                this.messagesContainer.innerHTML = '<div class="error-messages">Failed to load messages</div>';
            }
        } catch (error) {
            console.error('Error loading messages:', error);
            this.messagesContainer.innerHTML = '<div class="error-messages">Error loading messages</div>';
        }
    }

    showLoadMoreButton(podId, beforeTimestamp) {
        // Remove existing load more button if present
        const existingButton = document.querySelector('.load-more-messages');
        if (existingButton) {
            existingButton.remove();
        }

        const loadMoreButton = document.createElement('div');
        loadMoreButton.className = 'load-more-messages';
        loadMoreButton.innerHTML = `
            <button class="btn btn-secondary load-more-btn" data-pod-id="${podId}" data-before="${beforeTimestamp}">
                <i class="fas fa-chevron-up"></i> Load earlier messages
            </button>
        `;

        // Add click handler
        const button = loadMoreButton.querySelector('.load-more-btn');
        button.addEventListener('click', () => this.loadEarlierMessages(podId, beforeTimestamp));

        // Insert at the top of messages container
        this.messagesContainer.insertBefore(loadMoreButton, this.messagesContainer.firstChild);
    }

    async loadEarlierMessages(podId, beforeTimestamp) {
        const loadMoreButton = document.querySelector('.load-more-messages');
        const button = loadMoreButton.querySelector('.load-more-btn');
        
        // Show loading state
        button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
        button.disabled = true;

        try {
            const response = await fetch(`/api/messages/${podId}?limit=50&before=${beforeTimestamp}`);
            const data = await response.json();

            if (data.success && data.messages.length > 0) {
                // Save current scroll position
                const scrollHeight = this.messagesContainer.scrollHeight;
                
                // Insert older messages at the top
                data.messages.forEach((message, index) => {
                    const messageElement = this.createMessageElement(message);
                    this.messagesContainer.insertBefore(messageElement, loadMoreButton.nextSibling);
                });

                // Update load more button or remove if no more messages
                if (data.pagination.hasMore) {
                    button.innerHTML = '<i class="fas fa-chevron-up"></i> Load earlier messages';
                    button.disabled = false;
                    button.dataset.before = data.messages[0].createdAt;
                } else {
                    loadMoreButton.remove();
                    // Add a "beginning of conversation" indicator
                    const beginningIndicator = document.createElement('div');
                    beginningIndicator.className = 'conversation-beginning';
                    beginningIndicator.innerHTML = '<i class="fas fa-flag"></i> Beginning of conversation';
                    this.messagesContainer.insertBefore(beginningIndicator, this.messagesContainer.firstChild);
                }

                // Maintain scroll position
                const newScrollHeight = this.messagesContainer.scrollHeight;
                this.messagesContainer.scrollTop = newScrollHeight - scrollHeight;

            } else {
                // No more messages
                loadMoreButton.remove();
            }
        } catch (error) {
            console.error('Error loading earlier messages:', error);
            button.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Error loading messages';
            button.disabled = false;
        }
    }

    createMessageElement(message) {
        const messageElement = document.createElement('div');
        const isOwnMessage = message.username === this.currentUser.username;
        
        messageElement.className = `message ${isOwnMessage ? 'own' : 'other'}`;
        
        const timestamp = new Date(message.timestamp || message.createdAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        let contentHtml = '';
        
        // Check if this is an image message
        if (message.messageType === 'image' && message.image) {
            const image = message.image;
            contentHtml = `
                <div class="image-message">
                    <img src="${image.url}" alt="${image.originalName || 'Image'}" 
                         class="message-image" loading="lazy"
                         onclick="this.classList.toggle('fullscreen')">
                    <div class="image-info">
                        <span class="image-name">${this.escapeHtml(image.originalName || 'Image')}</span>
                        <span class="image-size">${this.formatFileSize(image.size || 0)}</span>
                    </div>
                </div>
            `;
        } else if (message.messageType === 'image' && message.attachments && message.attachments.length > 0) {
            // Fallback for old attachment format
            const attachment = message.attachments[0];
            contentHtml = `
                <div class="image-message">
                    <img src="${attachment.url}" alt="${attachment.originalName}" 
                         class="message-image" loading="lazy"
                         onclick="this.classList.toggle('fullscreen')">
                    <div class="image-info">
                        <span class="image-name">${this.escapeHtml(attachment.originalName)}</span>
                        <span class="image-size">${this.formatFileSize(attachment.size)}</span>
                    </div>
                </div>
            `;
        } else {
            // Text message
            contentHtml = `<div class="message-content">${this.escapeHtml(message.content)}</div>`;
        }
        
        messageElement.innerHTML = `
            <div class="message-header">
                <span class="username">${this.escapeHtml(message.username)}</span>
                <span class="timestamp">${timestamp}</span>
            </div>
            ${contentHtml}
        `;
        
        return messageElement;
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    showMessageInfo(totalMessages, loadedMessages) {
        // Remove existing info if present
        const existingInfo = document.querySelector('.message-info');
        if (existingInfo) {
            existingInfo.remove();
        }

        if (totalMessages > loadedMessages) {
            const messageInfo = document.createElement('div');
            messageInfo.className = 'message-info';
            messageInfo.innerHTML = `
                <i class="fas fa-info-circle"></i> 
                Showing ${loadedMessages} of ${totalMessages} messages
            `;
            
            // Insert after the chat header
            const chatHeader = document.querySelector('.chat-header');
            if (chatHeader) {
                chatHeader.insertAdjacentElement('afterend', messageInfo);
            }

            // Auto-hide after 5 seconds
            setTimeout(() => {
                if (messageInfo.parentNode) {
                    messageInfo.style.opacity = '0';
                    setTimeout(() => messageInfo.remove(), 300);
                }
            }, 5000);
        }
    }

    sendMessage() {
        // Step 2: Sending - On message form submit
        const content = this.messageInput.value.trim();
        
        if (!content || !this.currentPod) {
            if (!this.currentPod) {
                this.showToast('Please join a pod first', 'warning');
            }
            return;
        }

        // Get content and prepare message data
        const messageData = {
            podId: this.currentPod._id,
            userId: this.currentUser.id,
            username: this.currentUser.username,
            content: content
        };

        console.log('Sending message:', messageData);

        // Step 2: Emit sendMessage event to Socket.io server
        this.socket.emit('sendMessage', messageData);
        
        // Clear input and stop typing indicator
        this.messageInput.value = '';
        this.stopTyping();
        
        // Give visual feedback
        this.messageInput.placeholder = 'Message sent...';
        setTimeout(() => {
            this.messageInput.placeholder = 'Type a message...';
        }, 1000);
    }

    addMessage(message, scroll = true) {
        const messageElement = this.createMessageElement(message);
        
        // Step 2: Instantly append the new message to the chat window DOM
        // Add animation for new messages (real-time visual feedback)
        if (scroll) {
            messageElement.style.opacity = '0';
            messageElement.style.transform = 'translateY(20px)';
            
            this.messagesContainer.appendChild(messageElement);
            
            // Animate in with smooth transition
            setTimeout(() => {
                messageElement.style.transition = 'all 0.3s ease';
                messageElement.style.opacity = '1';
                messageElement.style.transform = 'translateY(0)';
            }, 50);
            
            // Add a subtle highlight for real-time messages
            messageElement.classList.add('new-message');
            setTimeout(() => {
                messageElement.classList.remove('new-message');
            }, 2000);
            
        } else {
            this.messagesContainer.appendChild(messageElement);
        }
        
        // Step 2: Scroll to the bottom (show latest messages)
        if (scroll) {
            this.scrollToBottom();
        }
    }

    addSystemMessage(text) {
        const messageElement = document.createElement('div');
        messageElement.className = 'system-message';
        messageElement.textContent = text;
        
        this.messagesContainer.appendChild(messageElement);
        this.scrollToBottom();
    }

    scrollToBottom() {
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }

    handleTyping() {
        if (!this.currentPod) return;

        this.socket.emit('typing', {
            username: this.currentUser.username,
            podId: this.currentPod._id,
            isTyping: true
        });

        clearTimeout(this.typingTimeout);
        this.typingTimeout = setTimeout(() => this.stopTyping(), 2000);
    }

    stopTyping() {
        if (!this.currentPod) return;

        this.socket.emit('typing', {
            username: this.currentUser.username,
            podId: this.currentPod._id,
            isTyping: false
        });
    }

    handleTypingIndicator(data) {
        if (data.username === this.currentUser.username) return;

        if (data.isTyping) {
            this.typingUsers.add(data.username);
        } else {
            this.typingUsers.delete(data.username);
        }

        this.updateTypingIndicator();
    }

    updateTypingIndicator() {
        const typingArray = Array.from(this.typingUsers);
        
        if (typingArray.length === 0) {
            this.typingIndicator.innerHTML = '';
            return;
        }

        let text = '';
        if (typingArray.length === 1) {
            text = `${typingArray[0]} is typing...`;
        } else if (typingArray.length === 2) {
            text = `${typingArray[0]} and ${typingArray[1]} are typing...`;
        } else {
            text = `${typingArray.length} people are typing...`;
        }

        this.typingIndicator.innerHTML = `<div class="typing-text">${this.escapeHtml(text)}</div>`;
    }

    showCreatePodModal() {
        this.createPodModal.classList.add('active');
        document.getElementById('podName').focus();
    }

    hideCreatePodModal() {
        this.createPodModal.classList.remove('active');
        this.createPodForm.reset();
    }

    showBrowsePodsModal() {
        const browseModal = document.getElementById('browsePodsModal');
        if (browseModal) {
            browseModal.classList.add('active');
            this.loadBrowsePods();
            this.setupBrowsePodsEvents();
        }
    }

    hideBrowsePodsModal() {
        const browseModal = document.getElementById('browsePodsModal');
        if (browseModal) {
            browseModal.classList.remove('active');
        }
    }

    setupBrowsePodsEvents() {
        // Close modal events
        const closeBrowseModal = document.getElementById('closeBrowseModal');
        if (closeBrowseModal) {
            closeBrowseModal.addEventListener('click', () => this.hideBrowsePodsModal());
        }

        // Create from browse button
        const createFromBrowse = document.getElementById('createFromBrowse');
        if (createFromBrowse) {
            createFromBrowse.addEventListener('click', () => {
                this.hideBrowsePodsModal();
                this.showCreatePodModal();
            });
        }

        // Search functionality
        const searchInput = document.getElementById('podSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.filterBrowsePods(e.target.value));
        }

        // Filter tags
        document.querySelectorAll('.filter-tag').forEach(tag => {
            tag.addEventListener('click', (e) => {
                // Remove active from all tags
                document.querySelectorAll('.filter-tag').forEach(t => t.classList.remove('active'));
                // Add active to clicked tag
                e.target.classList.add('active');
                // Filter pods
                this.filterBrowsePodsByTag(e.target.dataset.filter);
            });
        });

        // Modal close on outside click
        const browseModal = document.getElementById('browsePodsModal');
        if (browseModal) {
            browseModal.addEventListener('click', (e) => {
                if (e.target === browseModal) {
                    this.hideBrowsePodsModal();
                }
            });
        }
    }

    async loadBrowsePods() {
        const container = document.getElementById('browsePodsContainer');
        const emptyState = document.getElementById('emptyBrowseState');
        
        try {
            // Show loading state
            container.innerHTML = `
                <div class="loading-pods">
                    <i class="fas fa-spinner fa-spin"></i>
                    <p>Loading pods...</p>
                </div>
            `;

            const response = await fetch('/api/pods');
            const data = await response.json();

            if (data.success && data.pods.length > 0) {
                this.renderBrowsePods(data.pods);
                emptyState.style.display = 'none';
            } else {
                container.innerHTML = '';
                emptyState.style.display = 'block';
            }
        } catch (error) {
            console.error('Error loading browse pods:', error);
            container.innerHTML = `
                <div class="error-state">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Failed to load pods. Please try again.</p>
                </div>
            `;
        }
    }

    renderBrowsePods(pods) {
        const container = document.getElementById('browsePodsContainer');
        
        container.innerHTML = pods.map(pod => {
            const isCurrentUserMember = pod.members && pod.members.some(member => 
                (member.user && member.user.username === this.currentUser.username) ||
                (typeof member.user === 'string' && member.user === this.currentUser._id)
            );

            const joinButtonText = isCurrentUserMember ? 
                '<i class="fas fa-check"></i> Joined' : 
                '<i class="fas fa-plus"></i> Join';
            
            const joinButtonClass = isCurrentUserMember ? 'join-pod-btn' : 'join-pod-btn';

            // Extract tags from pod name for filtering
            const tags = this.extractTagsFromPod(pod);

            return `
                <div class="browse-pod-item" data-pod-id="${pod._id}" data-tags="${tags.join(',')}">
                    <div class="browse-pod-header">
                        <div class="browse-pod-name">${this.escapeHtml(pod.name)}</div>
                        <div class="browse-pod-description">${this.escapeHtml(pod.description || 'No description available')}</div>
                        <div class="browse-pod-meta">
                            <span><i class="fas fa-users"></i> ${pod.memberCount || pod.members?.length || 0} members</span>
                            <span><i class="fas fa-user"></i> Created by ${this.escapeHtml(pod.creator?.username || 'Unknown')}</span>
                            <span><i class="fas fa-calendar"></i> ${new Date(pod.createdAt).toLocaleDateString()}</span>
                        </div>
                    </div>
                    <div class="browse-pod-content">
                        <div class="browse-pod-tags">
                            ${tags.map(tag => `<span class="browse-pod-tag">${tag}</span>`).join('')}
                        </div>
                        <div class="browse-pod-actions">
                            <button class="${joinButtonClass}" 
                                    data-pod-id="${pod._id}" 
                                    ${isCurrentUserMember ? 'disabled' : ''}>
                                ${joinButtonText}
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        // Add event listeners to join buttons
        container.querySelectorAll('.join-pod-btn:not([disabled])').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleJoinFromBrowse(e));
        });
    }

    extractTagsFromPod(pod) {
        const name = pod.name.toLowerCase();
        const description = (pod.description || '').toLowerCase();
        const tags = [];

        // Define tag mappings
        const tagMappings = {
            'javascript': ['javascript', 'js', 'node', 'react', 'vue', 'angular'],
            'python': ['python', 'django', 'flask', 'ml', 'ai'],
            'react': ['react', 'jsx', 'component'],
            'nodejs': ['node', 'nodejs', 'express', 'npm'],
            'devops': ['devops', 'docker', 'kubernetes', 'aws', 'deployment', 'cloud'],
            'ai': ['ai', 'ml', 'machine learning', 'artificial intelligence', 'data science']
        };

        // Check for tag matches
        Object.keys(tagMappings).forEach(tag => {
            if (tagMappings[tag].some(keyword => name.includes(keyword) || description.includes(keyword))) {
                tags.push(tag);
            }
        });

        return tags.length > 0 ? tags : ['general'];
    }

    filterBrowsePods(searchTerm) {
        const trimmedTerm = searchTerm.toLowerCase().trim();
        const items = document.querySelectorAll('.browse-pod-item');
        const emptyState = document.getElementById('emptyBrowseState');
        let visibleCount = 0;

        items.forEach(item => {
            const podName = item.querySelector('.browse-pod-name').textContent.toLowerCase();
            const podDesc = item.querySelector('.browse-pod-description').textContent.toLowerCase();
            const isVisible = podName.includes(trimmedTerm) ||
                            podDesc.includes(trimmedTerm);

            item.style.display = isVisible ? 'block' : 'none';
            if (isVisible) visibleCount++;
        });

        emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
    }

    filterBrowsePodsByTag(tag) {
        const items = document.querySelectorAll('.browse-pod-item');
        const emptyState = document.getElementById('emptyBrowseState');
        let visibleCount = 0;

        items.forEach(item => {
            const podTags = item.dataset.tags.split(',');
            const isVisible = tag === 'all' || podTags.includes(tag);
            
            item.style.display = isVisible ? 'block' : 'none';
            if (isVisible) visibleCount++;
        });

        emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
    }

    async handleJoinFromBrowse(e) {
        const btn = e.target.closest('.join-pod-btn');
        const podId = btn.dataset.podId;

        // Find the pod object
        const response = await fetch('/api/pods');
        const data = await response.json();
        const pod = data.pods.find(p => p._id === podId);

        if (!pod) {
            this.showToast('Pod not found', 'error');
            return;
        }

        // Check if user is already a member
        const isAlreadyMember = pod.members && pod.members.some(member =>
            (member.user && member.user.username === this.currentUser.username) ||
            (typeof member.user === 'string' && member.user === this.currentUser._id)
        );

        if (isAlreadyMember) {
            // User is already a member, just enter the chat room
            this.hideBrowsePodsModal();
            this.enterChatRoom(pod);
            this.showToast(`Welcome back to ${pod.name}!`, 'success');
        } else {
            // User is not a member, show the join screen
            this.hideBrowsePodsModal();
            this.showJoinPodScreen(pod);
        }
    }

    async handleCreatePod(e) {
        e.preventDefault();
        
        const podName = document.getElementById('podName').value.trim();
        const podDescription = document.getElementById('podDescription').value.trim();
        const maxMembers = parseInt(document.getElementById('maxMembers').value);
        const isPrivate = document.getElementById('isPrivate').checked;

        // Validation
        if (!podName) {
            this.showToast('Pod name is required', 'error');
            return;
        }

        if (podName.length < 2 || podName.length > 50) {
            this.showToast('Pod name must be between 2 and 50 characters', 'error');
            return;
        }

        const podData = {
            name: podName,
            description: podDescription,
            maxMembers: maxMembers,
            isPrivate: isPrivate,
            creatorUsername: this.currentUser.username
        };

        try {
            const response = await fetch('/api/pods', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(podData)
            });

            const data = await response.json();

            if (data.success) {
                this.hideCreatePodModal();
                this.loadPods();
                this.showToast('Pod created successfully! 🎉', 'success');
                
                // Auto-join the created pod after a brief delay
                setTimeout(() => this.joinPod(data.pod._id), 500);
            } else {
                this.showToast(data.message || 'Failed to create pod', 'error');
            }
        } catch (error) {
            console.error('Error creating pod:', error);
            this.showToast('Error creating pod. Please try again.', 'error');
        }
    }

    showMessageConfirmation(messageId) {
        // Add a subtle checkmark to the message to show it's stored in MongoDB
        const messageElement = document.querySelector(`[data-message-id="${messageId}"]`);
        if (messageElement) {
            const confirmIcon = document.createElement('i');
            confirmIcon.className = 'fas fa-check message-confirmed';
            confirmIcon.title = 'Stored in database';
            messageElement.appendChild(confirmIcon);
            
            // Remove after 2 seconds
            setTimeout(() => {
                if (confirmIcon.parentNode) {
                    confirmIcon.remove();
                }
            }, 2000);
        }
    }

    updateOnlineUsersList(usersList) {
        const onlineUsersContainer = document.getElementById('onlineUsersList');
        if (!onlineUsersContainer) return;

        if (!usersList || usersList.length === 0) {
            onlineUsersContainer.innerHTML = '<div class="empty-state-small">No users online</div>';
            return;
        }

        const html = usersList.map(username => `
            <div class="user-item">
                <div class="user-avatar">
                    <i class="fas fa-user-circle"></i>
                </div>
                <div class="user-info">
                    <span class="username">${username}</span>
                    <div class="status online">
                        <i class="fas fa-circle"></i> Online
                    </div>
                </div>
            </div>
        `).join('');

        onlineUsersContainer.innerHTML = html;
    }

    async handleImageUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            this.showToast('Please select an image file', 'error');
            return;
        }

        // Validate file size (5MB limit)
        const maxSize = 5 * 1024 * 1024; // 5MB
        if (file.size > maxSize) {
            this.showToast('Image size must be less than 5MB', 'error');
            return;
        }

        if (!this.currentPod) {
            this.showToast('Please select a pod first', 'error');
            return;
        }

        try {
            this.showToast('Uploading image... 📤', 'info');

            const formData = new FormData();
            formData.append('image', file);
            formData.append('podId', this.currentPod._id);
            formData.append('username', this.currentUser.username);
            formData.append('userId', this.currentUser._id || '');

            // Upload to MongoDB GridFS
            const response = await fetch('/api/images/upload-image-db', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                this.showToast('Image uploaded successfully! 📸', 'success');
                
                // Send image message via Socket.io for real-time delivery
                const imageMessage = {
                    content: `📸 Image: ${data.fileInfo.originalName}`,
                    podId: this.currentPod._id,
                    userId: this.currentUser._id || undefined,
                    username: this.currentUser.username,
                    messageType: 'image',
                    image: {
                        url: data.imageUrl,
                        originalName: data.fileInfo.originalName,
                        mimeType: data.fileInfo.mimetype,
                        size: data.fileInfo.size,
                        gridFSId: data.gridFSId,
                        storageType: 'gridfs'
                    }
                };

                this.socket.emit('sendMessage', imageMessage);
                
            } else {
                this.showToast(data.message || 'Failed to upload image', 'error');
            }
        } catch (error) {
            console.error('Image upload error:', error);
            this.showToast('Error uploading image', 'error');
        }

        // Clear the input
        event.target.value = '';
    }

    handleLogout() {
        // Use the authentication manager for logout
        if (window.authManager) {
            window.authManager.logout();
        }
    }

    async handleJoinPodConfirm() {
        if (!this.pendingPod) return;

        const pod = this.pendingPod;
        this.pendingPod = null;

        // Hide the join screen
        this.hideJoinPodScreen();

        // Join the pod via API
        try {
            const response = await fetch(`/api/pods/${pod._id}/join`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: this.currentUser.username })
            });

            const data = await response.json();

            if (data.success) {
                // Successfully joined, enter the chat room
                this.enterChatRoom(data.pod);
                this.showToast(`Successfully joined ${pod.name}!`, 'success');
            } else {
                this.showToast(data.message || 'Failed to join pod', 'error');
            }
        } catch (error) {
            console.error('Error joining pod:', error);
            this.showToast('Error joining pod. Please try again.', 'error');
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    window.app = new ChatApp();
});