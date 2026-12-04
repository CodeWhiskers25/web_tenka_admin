import { Component, computed, inject } from '@angular/core';
import { Profile } from './components/profile/profile';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith, switchMap } from 'rxjs';
import { JsonPipe } from '@angular/common';
import { MainService } from '../../../shared/services/main-service';

@Component({
  selector: 'app-nav-bar',
  imports: [Profile],
  templateUrl: './nav-bar.html',
  styleUrl: './nav-bar.scss'
})
export class NavBar {
  private mainService = inject(MainService);

  title = computed(()=> this.mainService.titleMenu());
}
