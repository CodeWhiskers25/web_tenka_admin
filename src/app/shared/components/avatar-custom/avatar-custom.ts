import { Component, input, signal } from '@angular/core';

@Component({
  selector: 'avatar-custom',
  imports: [],
  templateUrl: './avatar-custom.html',
  styleUrl: './avatar-custom.scss'
})
export class AvatarCustom {
  src      = input<string | null>(null);
  size     = input<string>('36px');
  fallback = input<string>('/assets/images/avatar.png');

  imgSrc = signal<string | null>(null);

  ngOnInit() {
    this.imgSrc.set(this.src() ?? this.fallback());
  }

  onError() {
    this.imgSrc.set(this.fallback());
  }
}
