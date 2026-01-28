import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Api } from '../../../service/api';
import { DomSanitizer } from '@angular/platform-browser';

type NewsCategory = 'rma' | 'notification' | 'announcement';

interface NewsArticle {
  id: number;
  title: string;
  date: string;
  text: string;
  category: NewsCategory;
  image?: string;
  postUrl?: string;
  expanded?: boolean;
  benefits?: string[];
  sectionId?: string;
}

@Component({
  selector: 'app-news-and-announcement',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './news-and-announcement.html',
  styleUrls: ['./news-and-announcement.scss']
})
export class NewsAndAnnouncement implements OnInit {
  newsTitle = '';
  title = '';
  description: any;
  image: any;
  aboutCrstImageUrl: string | null = null;
  newsItems: any[] = [];
  displayedNewsCount: number = 6;
  
  expandedArticle: NewsArticle | null = null;
  
  constructor(
    private router: Router, 
    private api: Api,
    private sanitizer: DomSanitizer
  ) {}
  
  news: any[] = [];
  newsList: any[] = [];
  
  readonly textPreviewLimit = 220;
  activeCategory: NewsCategory = 'rma';
  visibleArticleCount: number = 6;
  loading: boolean = false;
  selectedArticle: any = null;
  readonly WORD_LIMIT = 40;
  
  newsArticles: NewsArticle[] = [];

  ngOnInit() {
    this.getNews();
  }

  getNews() {
    this.loading = true;
    this.api.getNews().subscribe({
      next: (response: any) => {
        if (response.data && response.data.length > 0) {
          const header = response.data[0];
          this.newsTitle = header.aboutPagesHeaderName;

          // Process each news item from API
          this.processNewsFromApi(response.data);
        }
        this.loading = false;
        console.log('News loaded:', this.newsArticles);
      },
      error: (error) => {
        console.error('Error fetching news:', error);
        this.loading = false;
        this.loadFallbackData();
      }
    });
  }

  private processNewsFromApi(apiData: any[]) {
    this.newsArticles = [];
    
    apiData.forEach((item: any, index: number) => {
      // Extract date from API - you may need to adjust this based on your actual API structure
      const articleDate = this.extractDateFromApiItem(item);
      
      const article: NewsArticle = {
        id: index + 1,
        title: item.title || item.aboutPagesHeaderName || 'Untitled News',
        date: articleDate,
        text: this.stripHtml(item.description || 'No content available'),
        category: this.mapCategory(item.aboutPagesHeaderName),
        image: undefined,
        postUrl: 'https://www.facebook.com/rmabhutan', // Default or get from API if available
        expanded: false,
        sectionId: item.sectionId
      };
      
      // Fetch image for this article
      if (item.sectionId) {
        this.fetchArticleImage(item.sectionId, article);
      }
      
      this.newsArticles.push(article);
    });
  }

  private extractDateFromApiItem(item: any): string {
    // Priority 1: Created/Original Date ("Keep it same as before")
    if (item.createdDate) return this.formatDate(item.createdDate);
    if (item.created_at) return this.formatDate(item.created_at);
    if (item.date) return this.formatDate(item.date);
    if (item.timestamp) return this.formatDate(item.timestamp);
    
    // Priority 2: Updated Date (Only if creation date is missing)
    if (item.updatedDate) return this.formatDate(item.updatedDate);
    if (item.updated_at) return this.formatDate(item.updated_at);
    if (item.lastModifiedDate) return this.formatDate(item.lastModifiedDate);
    
    // Priority 3: Extract from text
    const dateFromText = this.extractDateFromText(item.description || '');
    if (dateFromText) {
      return dateFromText;
    }
    
    // Priority 4: Fallback to current date (Today) 
    // This handles the case "if i add one more news added today i want to give that data gor today date"
    // (assuming new content might be missing a date field initially)
    return this.formatDate(new Date().toISOString());
  }

  private extractDateFromText(text: string): string | null {
    // Try to find common date patterns in the text
    const datePatterns = [
      /\b(\d{1,2}\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4})\b/i,
      /\b(\d{1,2}\/\d{1,2}\/\d{4})\b/,
      /\b(\d{4}-\d{1,2}-\d{1,2})\b/,
      /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}\b/i
    ];
    
    for (const pattern of datePatterns) {
      const match = text.match(pattern);
      if (match) {
        try {
          const date = new Date(match[1]);
          if (!isNaN(date.getTime())) {
            return this.formatDate(date.toISOString());
          }
        } catch (e) {
          // Continue to next pattern
        }
      }
    }
    
    return null;
  }

  private formatDate(dateString: string): string {
    try {
      const date = new Date(dateString);
      
      // Check if date is valid
      if (isNaN(date.getTime())) {
        return 'Recent';
      }
      
      // Format as "Month Day, Year" (e.g., "December 5, 2025")
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (e) {
      console.warn('Failed to format date:', dateString, e);
      return 'Recent';
    }
  }

  private fetchArticleImage(sectionId: string, article: NewsArticle) {
    this.api.getNewsImage(sectionId).subscribe({
      next: (res: Blob) => {
        if (res.size > 0) {
          const imageUrl = URL.createObjectURL(res);
          article.image = imageUrl;
        } else {
          // Use default image based on category
          article.image = this.getDefaultImage(article.category);
        }
      },
      error: (err) => {
        console.error('Error fetching article image:', err);
        article.image = this.getDefaultImage(article.category);
      }
    });
  }

  private getDefaultImage(category: NewsCategory): string {
    switch(category) {
      case 'rma':
        return 'assets/image/govnner.jpg';
      case 'notification':
        return 'assets/image/notification-placeholder.jpg';
      case 'announcement':
        return 'assets/image/announcement-placeholder.jpg';
      default:
        return 'assets/news/n1.png';
    }
  }

  private loadFallbackData() {
    // Fallback hardcoded data with proper dates
    this.newsArticles = [
      {
        id: 1,
        title: 'Appointment of the New Governor',
        date: 'December 5, 2025',
        text: `Welcoming Governor Yangchen Tshogyel to the Royal Monetary Authority...`,
        category: 'rma',
        image: 'assets/image/govnner.jpg',
        postUrl: 'https://www.facebook.com/rmabhutan',
        expanded: false,
      },
      {
        id: 2,
        title: 'Launch of the New Generation Banknotes',
        date: 'November 13, 2025',
        text: `A National Tribute in Currency: Bhutan Unveils New Generation Ngultrum Banknotes...`,
        category: 'rma',
        image: 'assets/image/money.jpg',
        postUrl: 'https://www.facebook.com/rmabhutan',
        expanded: false,
      },
      {
        id: 3,
        title: 'Public Notification on Refraining from Fraudulent Messages',
        date: 'December 10, 2025',
        text: `PUBLIC NOTIFICATION: Refrain from Engaging with Fraudulent Messages...`,
        category: 'notification',
        image: 'assets/image/notification-placeholder.jpg',
        postUrl: 'https://www.facebook.com/rmabhutan',
        expanded: false,
      },
      {
        id: 4,
        title: 'Public Notification on OTP Scams',
        date: 'November 10, 2025',
        text: `PUBLIC NOTIFICATION: Awareness on One-Time Password (OTP) Scams...`,
        category: 'notification',
        image: '/assets/image/OTP.jpg',
        postUrl: 'https://www.facebook.com/rmabhutan/',
        expanded: false,
      },
      {
        id: 5,
        title: 'Press Release: "Best New Banknote Series" Award',
        date: 'December 9, 2025',
        text: `PRESS RELEASE: Royal Monetary Authority Wins Prestigious...`,
        category: 'announcement',
        image: 'assets/image/money2.jpg',
        postUrl: 'https://www.facebook.com/rmabhutan',
        expanded: false,
      },
      {
        id: 6,
        title: 'The Governor of the (RMA) addressed the second batch of the Pelsung Cohort',
        date: 'December 24, 2025',
        text: `The Governor of the Royal Monetary Authority (RMA) addressed the second batch...`,
        category: 'rma',
        image: '/assets/image/metting pelsung.jpg',
        postUrl: 'https://www.facebook.com/rmabhutan',
        expanded: false,
      }
    ];
  }

  private mapCategory(name: string): NewsCategory {
    const n = (name || '').toLowerCase();
    if (n.includes('notification') || n.includes('public notification')) {
      return 'notification';
    }
    if (n.includes('announcement') || n.includes('press')) {
      return 'announcement';
    }
    return 'rma';
  }

  private stripHtml(html: string): string {
    return (html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  getGridLayoutClass(): string {
    const articleCount = this.getFilteredArticles().length;
    
    if (articleCount === 1) {
      return 'one-card';
    } else if (articleCount === 2) {
      return 'two-cards';
    } else {
      return 'three-or-more-cards';
    }
  }

  openFullPage(article: NewsArticle): void {
    this.expandedArticle = article;
    document.body.style.overflow = 'hidden';
  }
  
  closeFullPage(): void {
    this.expandedArticle = null;
    document.body.style.overflow = 'auto';
  }
  
  downloadDocument(article: NewsArticle): void {
    if (article.image) {
      const link = document.createElement('a');
      link.href = article.image;
      link.download = this.getDocumentName(article);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }

  getDocumentName(article: NewsArticle): string {
    const category = article.category === 'notification' ? 'Notification' : 'Document';
    const date = article.date.replace(/ /g, '-');
    return `${category}-${article.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}-${date}.png`;
  }

  setActiveCategory(category: string) {
    this.activeCategory = category as NewsCategory;
    this.visibleArticleCount = 6;
    this.closeFullPage();
  }

  getFilteredArticles(): NewsArticle[] {
    return this.newsArticles.filter(article => article.category === this.activeCategory);
  }

  getCategoryLabel(category: NewsCategory): string {
    switch(category) {
      case 'rma': return 'RMA News';
      case 'notification': return 'Public Notification';
      case 'announcement': return 'Announcement';
      default: return 'News';
    }
  }

  getCategoryTitle(): string {
    switch(this.activeCategory) {
      case 'rma': return 'RMA News';
      case 'notification': return 'Public Notifications';
      case 'announcement': return 'Announcements';
      default: return 'All News & Announcements';
    }
  }

  getCategoryDescription(): string {
    switch(this.activeCategory) {
      case 'rma': return 'Explore the official communications from the Royal Monetary Authority of Bhutan.';
      case 'notification': return 'Important alerts and advisories to keep the public informed and protected.';
      case 'announcement': return 'Discover latest announcements on key updates and important notices.';
      default: return 'Browse all the latest updates from CRST and RMA';
    }
  }

  loadMoreArticles() {
    this.visibleArticleCount += 3;
  }

  isTextTruncatable(text: string): boolean {
    return (text ?? '').length > this.textPreviewLimit;
  }

  getTruncatedText(text: string): string {
    const safeText = text ?? '';
    if (!this.isTextTruncatable(safeText)) {
      return safeText;
    }
    return `${safeText.slice(0, this.textPreviewLimit).trimEnd()}...`;
  }

  getArticleImage(article: NewsArticle): string {
    if (article.image) {
      return article.image;
    }
    return this.getDefaultImage(article.category);
  }

  // Add image error handler
  handleImageError(event: Event, article: NewsArticle) {
    const imgElement = event.target as HTMLImageElement;
    imgElement.src = this.getDefaultImage(article.category);
  }
}