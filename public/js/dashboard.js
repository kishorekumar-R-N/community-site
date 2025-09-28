// Dashboard functionality for Community Discovery
class CommunityDashboard {
    constructor(chatApp) {
        this.chatApp = chatApp;
        this.availablePods = [];
        this.joinedPods = [];
        this.init();
    }

    init() {
        this.createDashboardElements();
        this.setupEventListeners();
        this.loadCommunityData();
    }

    createDashboardElements() {
        // Check if dashboard elements already exist
        if (document.getElementById('communityDashboard')) {
            return;
        }

        // Create dashboard section in the sidebar
        const sidebar = document.querySelector('.sidebar');
        const dashboardSection = document.createElement('div');
        dashboardSection.className = 'sidebar-section';
        dashboardSection.id = 'communityDashboard';
        
        dashboardSection.innerHTML = `
            <div class="section-header">
                <h3><i class="fas fa-compass"></i> Discover Communities</h3>
                <button id="refreshCommunitiesBtn" class="btn-icon" title="Refresh">
                    <i class="fas fa-sync-alt"></i>
                </button>
            </div>
            <div class="dashboard-content">
                <div class="dashboard-tabs">
                    <button class="tab-btn active" data-tab="available">Available</button>
                    <button class="tab-btn" data-tab="joined">Joined</button>
                </div>
                <div class="tab-content">
                    <div id="availableCommunitiesTab" class="tab-pane active">
                        <div class="search-container">
                            <input type="text" id="communitySearch" placeholder="Search communities..." />
                            <i class="fas fa-search"></i>
                        </div>
                        <div class="filter-options">
                            <select id="categoryFilter">
                                <option value="">All Categories</option>
                                <option value="technology">Technology</option>
                                <option value="gaming">Gaming</option>
                                <option value="music">Music</option>
                                <option value="sports">Sports</option>
                                <option value="education">Education</option>
                                <option value="general">General</option>
                            </select>
                            <select id="sizeFilter">
                                <option value="">Any Size</option>
                                <option value="small">Small (1-25)</option>
                                <option value="medium">Medium (26-100)</option>
                                <option value="large">Large (100+)</option>
                            </select>
                        </div>
                        <div id="availableCommunitiesList" class="communities-list">
                            <!-- Available communities will be loaded here -->
                        </div>
                    </div>
                    <div id="joinedCommunitiesTab" class="tab-pane">
                        <div id="joinedCommunitiesList" class="communities-list">
                            <!-- Joined communities will be loaded here -->
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Insert dashboard before the existing pods list section
        const podsSection = sidebar.querySelector('.sidebar-section');
        sidebar.insertBefore(dashboardSection, podsSection);

        // Add CSS for dashboard
        this.injectDashboardStyles();
    }

    setupEventListeners() {
        // Tab switching
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('tab-btn')) {
                this.switchTab(e.target.dataset.tab);
            }
        });

        // Refresh button
        const refreshBtn = document.getElementById('refreshCommunitiesBtn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.refreshCommunities());
        }

        // Search functionality
        const searchInput = document.getElementById('communitySearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.showSearchResults(e.target.value));
            searchInput.addEventListener('focus', () => this.showSearchDropdown());
            searchInput.addEventListener('blur', () => setTimeout(() => this.hideSearchDropdown(), 150)); // Delay to allow clicks on dropdown
        }

        // Hide dropdown when clicking outside
        document.addEventListener('click', (e) => {
            const searchContainer = document.querySelector('.search-container');
            if (searchContainer && !searchContainer.contains(e.target)) {
                this.hideSearchDropdown();
            }
        });

        // Filter functionality
        const categoryFilter = document.getElementById('categoryFilter');
        const sizeFilter = document.getElementById('sizeFilter');
        
        if (categoryFilter) {
            categoryFilter.addEventListener('change', () => this.applyFilters());
        }
        
        if (sizeFilter) {
            sizeFilter.addEventListener('change', () => this.applyFilters());
        }
    }

    async loadCommunityData() {
        try {
            // First load joined communities to get user's current memberships
            await this.loadJoinedCommunities();
            
            // Then load and filter available communities
            await this.loadAvailableCommunities();
        } catch (error) {
            console.error('Error loading community data:', error);
            this.chatApp.showToast('Error loading communities', 'error');
        }
    }

    async loadAvailableCommunities() {
        try {
            const response = await fetch('/api/pods');
            const data = await response.json();

            if (data.success) {
                // Get the IDs of pods the user has already joined
                const joinedPodIds = this.joinedPods.map(pod => pod._id);
                
                // Filter out pods the user has already joined
                this.availablePods = data.pods.filter(pod => 
                    !joinedPodIds.includes(pod._id)
                );
                
                console.log('Available communities after filtering:', {
                    total: data.pods.length,
                    joined: joinedPodIds.length,
                    available: this.availablePods.length,
                    joinedIds: joinedPodIds
                });
                
                this.displayAvailableCommunities();
            }
        } catch (error) {
            console.error('Error loading available communities:', error);
        }
    }

    async loadJoinedCommunities() {
        if (!this.chatApp.currentUser) {
            console.log('No current user, skipping joined communities load');
            return;
        }

        try {
            const response = await fetch(`/api/users/profile/${this.chatApp.currentUser.username}`);
            const data = await response.json();

            if (data.success && data.user.joinedPods) {
                this.joinedPods = data.user.joinedPods;
                console.log('Loaded joined communities:', {
                    user: this.chatApp.currentUser.username,
                    joinedCount: this.joinedPods.length,
                    joinedPods: this.joinedPods.map(pod => ({ id: pod._id, name: pod.name }))
                });
                this.displayJoinedCommunities();
            } else {
                this.joinedPods = [];
                console.log('No joined communities found for user');
            }
        } catch (error) {
            console.error('Error loading joined communities:', error);
            this.joinedPods = [];
        }
    }

    displayAvailableCommunities() {
        const container = document.getElementById('availableCommunitiesList');
        if (!container) return;

        container.innerHTML = '';

        // Show filtering info
        const totalPods = this.availablePods.length + this.joinedPods.length;
        const filterInfo = document.createElement('div');
        filterInfo.className = 'filter-info';
        filterInfo.innerHTML = `
            <small><i class="fas fa-filter"></i> 
            Showing ${this.availablePods.length} available out of ${totalPods} total communities
            ${this.joinedPods.length > 0 ? `(${this.joinedPods.length} already joined)` : ''}
            </small>
        `;
        container.appendChild(filterInfo);

        if (this.availablePods.length === 0) {
            const emptyState = document.createElement('div');
            emptyState.className = 'empty-state';
            
            if (this.joinedPods.length > 0) {
                emptyState.innerHTML = `
                    <i class="fas fa-check-circle"></i>
                    <h4>All caught up!</h4>
                    <p>You've joined all available communities</p>
                    <button class="btn btn-secondary" onclick="document.querySelector('[data-tab=\\"joined\\"]').click()">
                        View Joined Communities
                    </button>
                `;
            } else {
                emptyState.innerHTML = `
                    <i class="fas fa-users"></i>
                    <h4>No communities available</h4>
                    <p>Be the first to create one!</p>
                    <button class="btn btn-primary" onclick="document.getElementById('createPodBtn').click()">
                        Create First Community
                    </button>
                `;
            }
            
            container.appendChild(emptyState);
            return;
        }

        this.availablePods.forEach(pod => {
            const podCard = this.createCommunityCard(pod, false);
            container.appendChild(podCard);
        });
    }

    displayJoinedCommunities() {
        const container = document.getElementById('joinedCommunitiesList');
        if (!container) return;

        container.innerHTML = '';

        if (this.joinedPods.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <p>You haven't joined any communities yet</p>
                    <button class="btn btn-primary" onclick="document.querySelector('[data-tab=\\"available\\"]').click()">
                        Discover Communities
                    </button>
                </div>
            `;
            return;
        }

        this.joinedPods.forEach(pod => {
            const podCard = this.createCommunityCard(pod, true);
            container.appendChild(podCard);
        });
    }

    async refreshCommunities() {
        // Show loading state
        const refreshBtn = document.getElementById('refreshCommunitiesBtn');
        if (refreshBtn) {
            const originalHTML = refreshBtn.innerHTML;
            refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            refreshBtn.disabled = true;
            
            setTimeout(() => {
                refreshBtn.innerHTML = originalHTML;
                refreshBtn.disabled = false;
            }, 2000);
        }

        // Reload all community data
        await this.loadCommunityData();
        this.chatApp.showToast('Communities refreshed!', 'success');
    }

    createCommunityCard(pod, isJoined) {
        const card = document.createElement('div');
        card.className = 'community-card';
        card.dataset.podId = pod._id;

        const memberCount = pod.memberCount || pod.members?.length || 0;
        const lastActivity = pod.lastActivity || pod.createdAt;
        const category = this.getCommunityCategory(pod.tags || []);

        card.innerHTML = `
            <div class="community-header">
                <div class="community-avatar">
                    <i class="fas ${this.getCommunityIcon(category)}"></i>
                </div>
                <div class="community-info">
                    <h4 class="community-name">${pod.name}</h4>
                    <p class="community-description">${pod.description || 'No description available'}</p>
                </div>
            </div>
            <div class="community-meta">
                <span class="member-count">
                    <i class="fas fa-users"></i> ${memberCount} members
                </span>
                <span class="category-tag">${category}</span>
            </div>
            <div class="community-stats">
                <span class="last-activity">
                    <i class="fas fa-clock"></i> ${this.formatLastActivity(lastActivity)}
                </span>
                ${pod.isPrivate ? '<span class="private-badge"><i class="fas fa-lock"></i> Private</span>' : ''}
            </div>
            <div class="community-actions">
                ${isJoined ? 
                    `<button class="btn btn-secondary leave-btn" data-pod-id="${pod._id}">
                        <i class="fas fa-sign-out-alt"></i> Leave
                    </button>
                    <button class="btn btn-primary open-btn" data-pod-id="${pod._id}">
                        <i class="fas fa-comments"></i> Open
                    </button>` :
                    `<button class="btn btn-primary join-btn" data-pod-id="${pod._id}">
                        <i class="fas fa-sign-in-alt"></i> Join
                    </button>`
                }
            </div>
        `;

        // Add event listeners
        const joinBtn = card.querySelector('.join-btn');
        const leaveBtn = card.querySelector('.leave-btn');
        const openBtn = card.querySelector('.open-btn');

        if (joinBtn) {
            joinBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.joinCommunity(pod);
            });
        }

        if (leaveBtn) {
            leaveBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.leaveCommunity(pod);
            });
        }

        if (openBtn) {
            openBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.chatApp.joinPod(pod);
            });
        }

        return card;
    }

    async joinCommunity(pod) {
        // Check if user is authenticated
        if (!this.chatApp.currentUser) {
            this.chatApp.showToast('Please login first to join communities', 'error');
            return;
        }

        if (!this.chatApp.currentUser.username) {
            this.chatApp.showToast('User authentication error. Please refresh and login again.', 'error');
            console.error('Current user missing username:', this.chatApp.currentUser);
            return;
        }

        // Find the join button and add loading state
        const joinBtn = document.querySelector(`[data-pod-id="${pod._id}"] .join-btn`);
        const originalHTML = joinBtn?.innerHTML;
        
        if (joinBtn) {
            joinBtn.classList.add('joining');
            joinBtn.innerHTML = '<i class="fas fa-spinner"></i> Joining...';
            joinBtn.disabled = true;
        }
        
        console.log('Attempting to join pod:', {
            podId: pod._id,
            podName: pod.name,
            username: this.chatApp.currentUser.username,
            currentUser: this.chatApp.currentUser
        });
        
        try {
            const response = await fetch(`/api/pods/${pod._id}/join`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ 
                    username: this.chatApp.currentUser.username 
                })
            });

            console.log('Join response status:', response.status);
            const data = await response.json();
            console.log('Join response data:', data);

            if (data.success) {
                // Add visual success feedback
                const communityCard = document.querySelector(`[data-pod-id="${pod._id}"]`);
                if (communityCard) {
                    communityCard.classList.add('just-joined');
                    setTimeout(() => communityCard.classList.remove('just-joined'), 1500);
                }
                
                this.chatApp.showToast(`Successfully joined ${pod.name}! 🎉`, 'success');
                
                // Update pod data with member count
                const updatedPod = data.pod || pod;
                updatedPod.members = data.pod?.members || [...(pod.members || []), { user: this.chatApp.currentUser }];
                
                // Move pod from available to joined
                this.availablePods = this.availablePods.filter(p => p._id !== pod._id);
                this.joinedPods.push(updatedPod);
                
                // Refresh displays
                this.displayAvailableCommunities();
                this.displayJoinedCommunities();
                
                // Refresh the main pods list
                await this.chatApp.loadPods();
                
                // Auto-open the pod after a brief delay
                setTimeout(() => {
                    this.chatApp.showToast(`Opening ${pod.name}...`, 'info');
                    this.chatApp.joinPod(updatedPod);
                }, 800);
                
            } else {
                // Restore button state on error
                if (joinBtn) {
                    joinBtn.classList.remove('joining');
                    joinBtn.innerHTML = originalHTML;
                    joinBtn.disabled = false;
                }
                
                console.error('Join failed:', data);
                
                // Handle specific error cases
                if (data.message.includes('already a member')) {
                    // User is already a member, refresh the UI to reflect this
                    this.chatApp.showToast('You are already a member of this community', 'info');
                    setTimeout(() => this.refreshCommunities(), 500);
                } else if (data.message.includes('User not found')) {
                    this.chatApp.showToast('Please refresh the page and login again', 'warning');
                } else {
                    this.chatApp.showToast(data.message || 'Failed to join community', 'error');
                }
            }
        } catch (error) {
            console.error('Join community error:', error);
            
            // Restore button state on error
            if (joinBtn) {
                joinBtn.classList.remove('joining');
                joinBtn.innerHTML = originalHTML;
                joinBtn.disabled = false;
            }
            
            this.chatApp.showToast('Network error. Please check your connection and try again.', 'error');
        }
    }

    async leaveCommunity(pod) {
        if (!confirm(`Are you sure you want to leave ${pod.name}?`)) {
            return;
        }

        try {
            const response = await fetch(`/api/pods/${pod._id}/leave`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username: this.chatApp.currentUser.username })
            });

            const data = await response.json();

            if (data.success) {
                this.chatApp.showToast(`Left ${pod.name}`, 'success');
                
                // Move pod from joined to available
                this.joinedPods = this.joinedPods.filter(p => p._id !== pod._id);
                this.availablePods.push(pod);
                
                // Refresh displays
                this.displayAvailableCommunities();
                this.displayJoinedCommunities();
                
                // Refresh the main pods list
                await this.chatApp.loadPods();
                
                // If currently in this pod, show welcome screen
                if (this.chatApp.currentPod && this.chatApp.currentPod.id === pod._id) {
                    this.chatApp.currentPod = null;
                    document.getElementById('welcomeScreen').classList.add('active');
                    document.getElementById('chatArea').classList.remove('active');
                }
                
            } else {
                this.chatApp.showToast(data.message || 'Failed to leave community', 'error');
            }
        } catch (error) {
            console.error('Leave community error:', error);
            this.chatApp.showToast('Error leaving community', 'error');
        }
    }

    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.tab-pane').forEach(pane => {
            pane.classList.remove('active');
        });
        document.getElementById(`${tabName}CommunitiesTab`).classList.add('active');
    }

    async refreshCommunities() {
        const refreshBtn = document.getElementById('refreshCommunitiesBtn');
        const icon = refreshBtn.querySelector('i');
        
        // Add spinning animation
        icon.classList.add('fa-spin');
        refreshBtn.disabled = true;

        try {
            await this.loadCommunityData();
            this.chatApp.showToast('Communities refreshed!', 'success');
        } catch (error) {
            this.chatApp.showToast('Error refreshing communities', 'error');
        } finally {
            // Remove spinning animation
            icon.classList.remove('fa-spin');
            refreshBtn.disabled = false;
        }
    }

    showSearchResults(searchTerm) {
        const trimmedTerm = searchTerm.toLowerCase().trim();
        const searchContainer = document.querySelector('.search-container');
        let dropdown = document.getElementById('searchDropdown');

        // Remove existing dropdown
        if (dropdown) {
            dropdown.remove();
        }

        if (trimmedTerm.length === 0) {
            return;
        }

        // Find matching communities
        const allCommunities = [...this.availablePods, ...this.joinedPods];
        const matches = allCommunities.filter(pod => {
            const name = pod.name.toLowerCase();
            const description = (pod.description || '').toLowerCase();
            return name.includes(trimmedTerm) || description.includes(trimmedTerm);
        });

        if (matches.length === 0) {
            return;
        }

        // Create dropdown
        dropdown = document.createElement('div');
        dropdown.id = 'searchDropdown';
        dropdown.className = 'search-dropdown';

        matches.slice(0, 5).forEach(pod => { // Limit to 5 results
            const isJoined = this.joinedPods.some(jp => jp._id === pod._id);
            const item = document.createElement('div');
            item.className = 'search-dropdown-item';
            item.dataset.podId = pod._id;

            const memberCount = pod.memberCount || pod.members?.length || 0;
            const category = this.getCommunityCategory(pod.tags || []);

            item.innerHTML = `
                <div class="search-item-header">
                    <div class="search-item-avatar">
                        <i class="fas ${this.getCommunityIcon(category)}"></i>
                    </div>
                    <div class="search-item-info">
                        <div class="search-item-name">${this.escapeHtml(pod.name)}</div>
                        <div class="search-item-meta">
                            <span><i class="fas fa-users"></i> ${memberCount}</span>
                            <span class="search-item-category">${category}</span>
                            ${isJoined ? '<span class="search-item-joined">Joined</span>' : ''}
                        </div>
                    </div>
                </div>
            `;

            item.addEventListener('click', () => {
                this.hideSearchDropdown();
                if (isJoined) {
                    this.chatApp.joinPod(pod);
                } else {
                    this.joinCommunity(pod);
                }
            });

            dropdown.appendChild(item);
        });

        searchContainer.appendChild(dropdown);
    }

    showSearchDropdown() {
        const dropdown = document.getElementById('searchDropdown');
        if (dropdown) {
            dropdown.style.display = 'block';
        }
    }

    hideSearchDropdown() {
        const dropdown = document.getElementById('searchDropdown');
        if (dropdown) {
            dropdown.style.display = 'none';
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    applyFilters() {
        const categoryFilter = document.getElementById('categoryFilter').value;
        const sizeFilter = document.getElementById('sizeFilter').value;
        const cards = document.querySelectorAll('#availableCommunitiesList .community-card');
        
        cards.forEach(card => {
            let show = true;
            
            // Category filter
            if (categoryFilter) {
                const categoryTag = card.querySelector('.category-tag').textContent.toLowerCase();
                if (categoryTag !== categoryFilter.toLowerCase()) {
                    show = false;
                }
            }
            
            // Size filter
            if (sizeFilter && show) {
                const memberText = card.querySelector('.member-count').textContent;
                const memberCount = parseInt(memberText.match(/\d+/)[0]);
                
                switch (sizeFilter) {
                    case 'small':
                        show = memberCount <= 25;
                        break;
                    case 'medium':
                        show = memberCount > 25 && memberCount <= 100;
                        break;
                    case 'large':
                        show = memberCount > 100;
                        break;
                }
            }
            
            card.style.display = show ? 'block' : 'none';
        });
    }

    getCommunityCategory(tags) {
        if (tags.length === 0) return 'General';
        
        const categoryMap = {
            'tech': 'Technology',
            'technology': 'Technology',
            'programming': 'Technology',
            'gaming': 'Gaming',
            'games': 'Gaming',
            'music': 'Music',
            'sports': 'Sports',
            'education': 'Education',
            'learning': 'Education'
        };
        
        for (const tag of tags) {
            if (categoryMap[tag.toLowerCase()]) {
                return categoryMap[tag.toLowerCase()];
            }
        }
        
        return 'General';
    }

    getCommunityIcon(category) {
        const iconMap = {
            'Technology': 'fa-code',
            'Gaming': 'fa-gamepad',
            'Music': 'fa-music',
            'Sports': 'fa-futbol',
            'Education': 'fa-graduation-cap',
            'General': 'fa-comments'
        };
        
        return iconMap[category] || 'fa-comments';
    }

    formatLastActivity(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diffInHours = (now - date) / (1000 * 60 * 60);

        if (diffInHours < 1) {
            return 'Active now';
        } else if (diffInHours < 24) {
            return `${Math.floor(diffInHours)}h ago`;
        } else if (diffInHours < 168) { // 7 days
            return `${Math.floor(diffInHours / 24)}d ago`;
        } else {
            return date.toLocaleDateString();
        }
    }

    injectDashboardStyles() {
        const styles = `
            .dashboard-content {
                background: white;
                border-radius: 8px;
                margin: 0 10px;
                box-shadow: 0 2px 4px rgba(0,0,0,0.05);
            }

            .dashboard-tabs {
                display: flex;
                border-bottom: 1px solid #e1e5e9;
            }

            .tab-btn {
                flex: 1;
                padding: 12px;
                border: none;
                background: none;
                cursor: pointer;
                font-weight: 600;
                color: #666;
                transition: all 0.3s ease;
            }

            .tab-btn.active {
                color: #667eea;
                border-bottom: 2px solid #667eea;
            }

            .tab-btn:hover {
                background: #f8f9fa;
            }

            .tab-pane {
                display: none;
                padding: 15px;
            }

            .tab-pane.active {
                display: block;
            }

            .search-container {
                position: relative;
                margin-bottom: 15px;
            }

            .search-container input {
                width: 100%;
                padding: 10px 35px 10px 15px;
                border: 2px solid #e1e5e9;
                border-radius: 25px;
                font-size: 14px;
            }

            .search-container i {
                position: absolute;
                right: 15px;
                top: 50%;
                transform: translateY(-50%);
                color: #999;
            }

            .filter-options {
                display: flex;
                gap: 10px;
                margin-bottom: 15px;
            }

            .filter-options select {
                flex: 1;
                padding: 8px 12px;
                border: 1px solid #e1e5e9;
                border-radius: 5px;
                font-size: 12px;
            }

            .communities-list {
                max-height: 400px;
                overflow-y: auto;
            }

            .community-card {
                border: 1px solid #e1e5e9;
                border-radius: 8px;
                padding: 15px;
                margin-bottom: 10px;
                transition: all 0.3s ease;
                cursor: pointer;
            }

            .community-card:hover {
                box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                transform: translateY(-2px);
            }

            .community-header {
                display: flex;
                align-items: flex-start;
                margin-bottom: 10px;
            }

            .community-avatar {
                width: 40px;
                height: 40px;
                border-radius: 50%;
                background: #667eea;
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                margin-right: 12px;
                flex-shrink: 0;
            }

            .community-info {
                flex: 1;
            }

            .community-name {
                margin: 0 0 5px 0;
                font-size: 16px;
                font-weight: 600;
                color: #333;
            }

            .community-description {
                margin: 0;
                font-size: 12px;
                color: #666;
                line-height: 1.4;
                display: -webkit-box;
                -webkit-line-clamp: 2;
                -webkit-box-orient: vertical;
                overflow: hidden;
            }

            .community-meta {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 8px;
                font-size: 12px;
            }

            .member-count {
                color: #666;
            }

            .member-count i {
                margin-right: 4px;
            }

            .category-tag {
                background: #e3f2fd;
                color: #1976d2;
                padding: 2px 8px;
                border-radius: 12px;
                font-size: 11px;
                font-weight: 500;
            }

            .community-stats {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 12px;
                font-size: 11px;
                color: #999;
            }

            .last-activity i {
                margin-right: 4px;
            }

            .private-badge {
                background: #fff3cd;
                color: #856404;
                padding: 2px 6px;
                border-radius: 10px;
                font-size: 10px;
            }

            .private-badge i {
                margin-right: 2px;
            }

            .community-actions {
                display: flex;
                gap: 8px;
            }

            .community-actions .btn {
                padding: 6px 12px;
                font-size: 12px;
                flex: 1;
            }

            .empty-state {
                text-align: center;
                padding: 30px 20px;
                color: #666;
            }

            .empty-state i {
                font-size: 3rem;
                color: #ddd;
                margin-bottom: 15px;
            }

            .empty-state p {
                margin-bottom: 15px;
                font-size: 14px;
            }

            .search-dropdown {
                position: absolute;
                top: 100%;
                left: 0;
                right: 0;
                background: white;
                border: 1px solid #e1e5e9;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                max-height: 300px;
                overflow-y: auto;
                z-index: 1000;
                margin-top: 2px;
            }

            .search-dropdown-item {
                padding: 12px 15px;
                cursor: pointer;
                border-bottom: 1px solid #f5f5f5;
                transition: background-color 0.2s ease;
            }

            .search-dropdown-item:hover {
                background-color: #f8f9fa;
            }

            .search-dropdown-item:last-child {
                border-bottom: none;
            }

            .search-item-header {
                display: flex;
                align-items: center;
                gap: 10px;
            }

            .search-item-avatar {
                width: 32px;
                height: 32px;
                border-radius: 50%;
                background: #667eea;
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                flex-shrink: 0;
                font-size: 14px;
            }

            .search-item-info {
                flex: 1;
                min-width: 0;
            }

            .search-item-name {
                font-weight: 600;
                font-size: 14px;
                color: #333;
                margin-bottom: 2px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }

            .search-item-meta {
                display: flex;
                align-items: center;
                gap: 8px;
                font-size: 11px;
                color: #666;
            }

            .search-item-meta span {
                display: flex;
                align-items: center;
                gap: 3px;
            }

            .search-item-category {
                background: #e3f2fd;
                color: #1976d2;
                padding: 1px 6px;
                border-radius: 8px;
                font-weight: 500;
            }

            .search-item-joined {
                background: #d4edda;
                color: #155724;
                padding: 1px 6px;
                border-radius: 8px;
                font-weight: 500;
            }

            @media (max-width: 768px) {
                .filter-options {
                    flex-direction: column;
                }

                .community-meta {
                    flex-direction: column;
                    align-items: flex-start;
                    gap: 5px;
                }

                .search-dropdown {
                    max-height: 250px;
                }

                .search-dropdown-item {
                    padding: 10px 12px;
                }
            }
        `;

        const styleElement = document.createElement('style');
        styleElement.textContent = styles;
        document.head.appendChild(styleElement);
    }
}

// Export for use in main app
window.CommunityDashboard = CommunityDashboard;