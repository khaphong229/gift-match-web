/**
 * Bộ kiểm thử đơn vị cho Proxy Route Guard (Middleware).
 */

import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import proxy from './proxy';

describe('Proxy Route Guard', () => {
  describe('unauthenticated visitor', () => {
    it('allows access to landing page', () => {
      const req = new NextRequest('http://localhost:3000/');
      const response = proxy(req);

      expect(response.headers.get('location')).toBeNull();
    });

    it('allows access to login page', () => {
      const req = new NextRequest('http://localhost:3000/dang-nhap');
      const response = proxy(req);

      expect(response.headers.get('location')).toBeNull();
    });

    it('allows access to register page', () => {
      const req = new NextRequest('http://localhost:3000/dang-ky');
      const response = proxy(req);

      expect(response.headers.get('location')).toBeNull();
    });

    it('allows access to register page via dang-ki alias', () => {
      const req = new NextRequest('http://localhost:3000/dang-ki');
      const response = proxy(req);

      expect(response.headers.get('location')).toBeNull();
    });

    it('allows access to login page via /login alias', () => {
      const req = new NextRequest('http://localhost:3000/login');
      const response = proxy(req);

      expect(response.headers.get('location')).toBeNull();
    });

    it('allows access to forgot password page', () => {
      const req = new NextRequest('http://localhost:3000/quen-mat-khau');
      const response = proxy(req);

      expect(response.headers.get('location')).toBeNull();
    });

    it('allows access to password change page', () => {
      const req = new NextRequest('http://localhost:3000/password-change?hash=abc&expires=123');
      const response = proxy(req);

      expect(response.headers.get('location')).toBeNull();
    });

    it('allows access to the Open Graph image for link previews', () => {
      const req = new NextRequest('http://localhost:3000/opengraph-image');
      const response = proxy(req);

      expect(response.headers.get('location')).toBeNull();
    });

    it('redirects to /dang-nhap when accessing protected /trang-chu', () => {
      const req = new NextRequest('http://localhost:3000/trang-chu');
      const response = proxy(req);

      expect(response.headers.get('location')).toBe('http://localhost:3000/dang-nhap');
    });

    it('redirects to /dang-nhap when accessing protected /nguoi-nhan', () => {
      const req = new NextRequest('http://localhost:3000/nguoi-nhan');
      const response = proxy(req);

      expect(response.headers.get('location')).toBe('http://localhost:3000/dang-nhap');
    });
  });

  describe('authenticated user', () => {
    it('redirects from landing page / to /trang-chu', () => {
      const req = new NextRequest('http://localhost:3000/', {
        headers: {
          cookie: 'auth_token=valid-jwt-token-xyz',
        },
      });
      const response = proxy(req);

      expect(response.headers.get('location')).toBe('http://localhost:3000/trang-chu');
    });

    it('redirects from /dang-nhap to /trang-chu', () => {
      const req = new NextRequest('http://localhost:3000/dang-nhap', {
        headers: {
          cookie: 'auth_token=valid-jwt-token-xyz',
        },
      });
      const response = proxy(req);

      expect(response.headers.get('location')).toBe('http://localhost:3000/trang-chu');
    });

    it('redirects from /dang-ki to /trang-chu', () => {
      const req = new NextRequest('http://localhost:3000/dang-ki', {
        headers: {
          cookie: 'auth_token=valid-jwt-token-xyz',
        },
      });
      const response = proxy(req);

      expect(response.headers.get('location')).toBe('http://localhost:3000/trang-chu');
    });

    it('redirects from /quen-mat-khau to /trang-chu', () => {
      const req = new NextRequest('http://localhost:3000/quen-mat-khau', {
        headers: {
          cookie: 'auth_token=valid-jwt-token-xyz',
        },
      });
      const response = proxy(req);

      expect(response.headers.get('location')).toBe('http://localhost:3000/trang-chu');
    });

    it('allows access to protected /trang-chu', () => {
      const req = new NextRequest('http://localhost:3000/trang-chu', {
        headers: {
          cookie: 'auth_token=valid-jwt-token-xyz',
        },
      });
      const response = proxy(req);

      expect(response.headers.get('location')).toBeNull();
    });

    it('allows access to protected /nguoi-nhan', () => {
      const req = new NextRequest('http://localhost:3000/nguoi-nhan', {
        headers: {
          cookie: 'auth_token=valid-jwt-token-xyz',
        },
      });
      const response = proxy(req);

      expect(response.headers.get('location')).toBeNull();
    });

    it('allows access to password-change page when authenticated', () => {
      const req = new NextRequest('http://localhost:3000/password-change?hash=abc', {
        headers: {
          cookie: 'auth_token=valid-jwt-token-xyz',
        },
      });
      const response = proxy(req);

      expect(response.headers.get('location')).toBeNull();
    });
  });
});
