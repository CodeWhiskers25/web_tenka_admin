import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { catchError, map, Observable, of } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { UserProfileI } from '../interfaces/user-profile.interface';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  
  private http = inject(HttpClient);

  private baseUrl = environment.baseUrl;

  private _token = signal<string|null>(localStorage.getItem('token'));
 
  set token(token: string){
    this._token.set(token)
    localStorage.setItem('token', token)
  }

  clearToken(): void {
    this._token.set(null);
    localStorage.removeItem('token');
  }

  login(userName: string, password: string): Observable<boolean> {
    return this.http.post<{token: string, msg:string}>(
      `${this.baseUrl}/auth/login`,
      {
        userName: userName,
        password:password,
      }
    ).pipe(
      map(resp => {
        this.token = resp.token!
        return true;
      }),
      catchError((_)=> { 
          return of(false)
        }
      )
    )
  }

  changePassword(password: string, newPassword: string): Observable<boolean> {
    if (!password || !newPassword || password === newPassword) {
      return of(false);
    }

    return this.http.post<{token: string}>(
      `${this.baseUrl}/auth/change-password`,
      {
        password: password,
        newPassword: newPassword,
      }
    ).pipe(
      map(resp => {
        this.token = resp.token
        return true
      }),
      catchError((_)=> {
          return of(false)
        }
      )
    )

  }

  logout(): Observable<boolean> {
    return this.http.post<void>(`${this.baseUrl}/auth/logout`, {}).pipe(
      map(() => {
        this.clearToken();
        return true;
      }),
      catchError(() => {
        this.clearToken();
        return of(false);
      })
    );
  }

  getProfile(): Observable<UserProfileI> {
    return this.http.get<UserProfileI>(`${this.baseUrl}/user/profile`).pipe(
      map(profile => {
        if (
          profile.id == null ||
          profile.userName == null ||
          profile.companyId == null
        ) {
          throw new Error('Perfil incompleto: faltan campos requeridos');
        }
        return profile;
      })
    );
  }

}
