import { Component } from '@angular/core';
import {
  LucideBug,
  LucideLightbulb,
  LucideFileText,
  LucideWrench,
  LucideTrophy,
  LucideStar,
  LucideMessageCircle,
  LucideBookOpen,
  LucideCheck,
} from '@lucide/angular';
import { CodeBlockComponent } from '../../../components/code-block/code-block.component';

@Component({
  selector: 'app-contributing',
  imports: [
    CodeBlockComponent,
    LucideBug,
    LucideLightbulb,
    LucideFileText,
    LucideWrench,
    LucideTrophy,
    LucideStar,
    LucideMessageCircle,
    LucideBookOpen,
    LucideCheck,
  ],
  templateUrl: './contributing.component.html',
  styleUrl: './contributing.component.css',
})
export class ContributingComponent {}
