// File: src/app/home/components/our-services/our-services.ts

import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Api } from '../../../service/api';

@Component({
  selector: 'app-our-services',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './our-services.html',
  styleUrls: ['./our-services.scss']
})
export class OurServices implements OnInit, OnDestroy {
  // ✅ This array must be populated with objects that have 'title', 'description', and 'image'.
  // steps = [
  //   { 
  //     title: 'Search Registered Interests', 
  //     description: 'Lorem ipsum is simply dummy text of the printing and typesetting industry. Lorem ipsum has been the industry\'s', 
  //     image: 'assets/images/search.svg' 
  //   },
  //   { 
  //     title: 'Register a new Security Interest', 
  //     description: 'Lorem ipsum is simply dummy text of the printing and typesetting industry. Lorem ipsum has been the industry\'s', 
  //     image: 'assets/images/register.svg' 
  //   },
  //   // Add more steps as needed
  // ];
  services: {
    title: string;
    previewText: string;
    fullText: string[];
    expanded: boolean;
  }[] = [];
getColumnData(textArray: string[], columns: number): string[][] {
  const result: string[][] = Array.from({ length: columns }, () => []);
  const itemsPerColumn = Math.ceil(textArray.length / columns);
  
  textArray.forEach((item, index) => {
    const columnIndex = Math.floor(index / itemsPerColumn);
    if (columnIndex < columns) {
      result[columnIndex].push(item);
    }
  });
  
  return result;
}
getServiceIcon(title: string): string {
  const iconMap: { [key: string]: string } = {
    'Search': 'fas fa-search',
    'Registration': 'fas fa-file-signature',
    'Amendment': 'fas fa-edit',
    'Continuity': 'fas fa-sync-alt',
    'Discharge/Release': 'fas fa-check-circle'
  };
  
  // Extract the main title without number
  const mainTitle = title.replace(/^\d+\.\s*/, '');
  return iconMap[mainTitle] || 'fas fa-info-circle';
}
  toggleReadMore(index: number) {
    this.services[index].expanded = !this.services[index].expanded;
  }
  steps: any[] = [];  
  aboutUsTitle:string='';
   aboutUsContent: string='';
   title:string='';
   description:any;
   servicesHeader: any;
  //  services: any[] = [];
  subtitle: any;
  heroImageUrl: string | null = null;

  // ✅ These properties and methods must exist in your class
  currentStep = 0;
  intervalId: any;
  constructor(
    private router: Router, 
    private api:Api

  ) {}
  ngOnInit() {
    this.startAutoSlide();
    this.getServices();

  }

  ngOnDestroy() {
    clearInterval(this.intervalId);
  }

  startAutoSlide() {
    this.intervalId = setInterval(() => {
      this.currentStep = (this.currentStep + 1) % this.steps.length;
    }, 4000);
  }

  goToStep(index: number) {
    this.currentStep = index;
    clearInterval(this.intervalId);
    this.startAutoSlide();
  }
  getServices() {
    this.api.getServices().subscribe((response: any) => {
      if (response.data && response.data.length > 0) {
  
        const header = response.data[0];
        this.servicesHeader = header.aboutPagesHeaderName;
        this.title = header.title;
        this.subtitle = header.subtitle;

        this.api.getImage(header.sectionId).subscribe({
          next: (res: Blob) => {
            this.heroImageUrl = URL.createObjectURL(res);
          },
          error: (err) => console.error('Error fetching hero image:', err)
        });
  
        this.services = response.data.map((item: any) => {
          const rawParagraphs = this.extractParagraphs(item.description || '');
          const firstLine = rawParagraphs[0] || '';
          const previewLimit = 180;
          const previewText =
            firstLine.length > previewLimit
              ? `${firstLine.slice(0, previewLimit).trim()}...`
              : firstLine;

          const lowerSubtitle = (item.subtitle || '').toLowerCase();
          let paragraphs = rawParagraphs;

          if (lowerSubtitle.includes('search')) {
            paragraphs = this.highlightSearchParagraphs(rawParagraphs);
          } else if (lowerSubtitle.includes('registration')) {
            paragraphs = this.highlightRegistrationParagraphs(rawParagraphs);
          }

          return {
            title: item.subtitle || '',
            previewText,
            fullText: paragraphs,
            expanded: false
          };
        });
  
      }
      console.log(response);
    }, (error) => console.log(error));
  }

  private stripHtml(html: string): string {
    return (html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  private extractParagraphs(html: string): string[] {
    return (html || '')
      .split(/<\/p>/i)
      .map(part => this.stripHtml(part))
      .map(text => text.trim())
      .filter(text => text.length > 0);
  }

  private highlightSearchParagraphs(paragraphs: string[]): string[] {
    return paragraphs.map(p => {
      let result = p;
      result = result.replace(/"Search"/g, '<strong>"Search"</strong>');
      result = result.replace(/\bPublic\b/g, '<strong>Public</strong>');
      result = result.replace(/Financial Service Providers\s*\(FSPs\)/g, '<strong>Financial Service Providers (FSPs)</strong>');
      result = result.replace(/Search Criteria:/g, '<strong>Search Criteria:</strong>');
      result = result.replace(/\bPublic:/g, '<strong>Public:</strong>');
      result = result.replace(/\bFSPs\b/g, '<strong>FSPs</strong>');
      return result;
    });
  }

  private highlightRegistrationParagraphs(paragraphs: string[]): string[] {
    if (!paragraphs.length) {
      return paragraphs;
    }

    const combined = paragraphs.join(' ');
    const movableIdx = combined.indexOf('For movable property');
    const immovableIdx = combined.indexOf('For immovable property');

    if (movableIdx === -1 || immovableIdx === -1) {
      return paragraphs.map((p, index) =>
        index === 0 ? p.replace(/^Registration\b/, '<strong>Registration</strong>') : p
      );
    }

    const intro = combined.slice(0, movableIdx).trim();
    const movable = combined.slice(movableIdx, immovableIdx).trim();
    const immovable = combined.slice(immovableIdx).trim();

    const result: string[] = [];

    if (intro) {
      result.push(intro.replace(/^Registration\b/, '<strong>Registration</strong>'));
    }
    if (movable) {
      result.push(movable);
    }
    if (immovable) {
      result.push(immovable);
    }

    return result;
  }
}
