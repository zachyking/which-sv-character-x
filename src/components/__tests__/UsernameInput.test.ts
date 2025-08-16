/**
 * Basic functional tests for UsernameInput component
 * These tests verify the core validation logic without requiring complex DOM testing
 */

import { isValidUsername } from '../../types/validation';

describe('UsernameInput Validation Logic', () => {
  describe('Username validation', () => {
    it('should validate correct usernames', () => {
      const validUsernames = [
        'elonmusk',
        'user123',
        'test_user',
        'a',
        'user_name_123',
        'ABC123',
      ];

      validUsernames.forEach((username) => {
        expect(isValidUsername(username)).toBe(true);
      });
    });

    it('should reject invalid usernames', () => {
      const invalidUsernames = [
        '', // empty
        'user-name', // hyphen not allowed
        'user@name', // @ not allowed
        'user name', // space not allowed
        'user!', // special character not allowed
        'verylongusernamethatexceedslimit', // too long (>15 chars)
        'user.name', // dot not allowed
        'user#name', // hash not allowed
      ];

      invalidUsernames.forEach((username) => {
        expect(isValidUsername(username)).toBe(false);
      });
    });

    it('should handle edge cases', () => {
      // Exactly 15 characters (max length)
      expect(isValidUsername('123456789012345')).toBe(true);

      // 16 characters (too long)
      expect(isValidUsername('1234567890123456')).toBe(false);

      // Single character
      expect(isValidUsername('a')).toBe(true);

      // Only numbers
      expect(isValidUsername('123456')).toBe(true);

      // Only underscores
      expect(isValidUsername('___')).toBe(true);

      // Mixed valid characters
      expect(isValidUsername('user_123')).toBe(true);
    });
  });

  describe('Component validation helpers', () => {
    // Test the validation logic that would be used in the component
    const validateUsernameInput = (username: string): string | null => {
      if (!username.trim()) {
        return null; // Don't show error for empty input
      }

      // Remove @ symbol if user includes it
      const cleanUsername = username.replace(/^@/, '');

      if (cleanUsername.length === 0) {
        return 'Username cannot be empty';
      }

      if (cleanUsername.length > 15) {
        return 'Username must be 15 characters or less';
      }

      if (!/^[a-zA-Z0-9_]+$/.test(cleanUsername)) {
        return 'Username can only contain letters, numbers, and underscores';
      }

      if (!isValidUsername(cleanUsername)) {
        return 'Please enter a valid Twitter username';
      }

      return null;
    };

    it('should handle @ symbol removal', () => {
      expect(validateUsernameInput('@elonmusk')).toBe(null);
      expect(validateUsernameInput('elonmusk')).toBe(null);
      expect(validateUsernameInput('@')).toBe('Username cannot be empty');
    });

    it('should provide appropriate error messages', () => {
      expect(validateUsernameInput('verylongusernamethatexceedslimit')).toBe(
        'Username must be 15 characters or less'
      );
      expect(validateUsernameInput('user-name')).toBe(
        'Username can only contain letters, numbers, and underscores'
      );
      expect(validateUsernameInput('user@name')).toBe(
        'Username can only contain letters, numbers, and underscores'
      );
      expect(validateUsernameInput('')).toBe(null); // Empty should not show error
      expect(validateUsernameInput('   ')).toBe(null); // Whitespace should not show error
    });

    it('should validate successful cases', () => {
      const validCases = ['elonmusk', 'user123', 'test_user', '@validuser'];
      validCases.forEach((username) => {
        expect(validateUsernameInput(username)).toBe(null);
      });
    });
  });

  describe('Form submission logic', () => {
    const shouldAllowSubmission = (
      username: string,
      isLoading: boolean,
      disabled: boolean
    ): boolean => {
      if (isLoading || disabled) return false;

      const cleanUsername = username.replace(/^@/, '');
      return isValidUsername(cleanUsername) && cleanUsername.length > 0;
    };

    it('should allow submission for valid usernames', () => {
      expect(shouldAllowSubmission('elonmusk', false, false)).toBe(true);
      expect(shouldAllowSubmission('@elonmusk', false, false)).toBe(true);
      expect(shouldAllowSubmission('user123', false, false)).toBe(true);
    });

    it('should prevent submission when loading or disabled', () => {
      expect(shouldAllowSubmission('elonmusk', true, false)).toBe(false);
      expect(shouldAllowSubmission('elonmusk', false, true)).toBe(false);
      expect(shouldAllowSubmission('elonmusk', true, true)).toBe(false);
    });

    it('should prevent submission for invalid usernames', () => {
      expect(shouldAllowSubmission('', false, false)).toBe(false);
      expect(shouldAllowSubmission('invalid-user', false, false)).toBe(false);
      expect(shouldAllowSubmission('user@name', false, false)).toBe(false);
    });
  });
});
