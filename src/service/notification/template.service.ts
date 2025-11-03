import { Injectable } from '@nestjs/common';

@Injectable()
export class TemplateService {
  /**
   * Renders a template by substituting {{variable}} placeholders with values
   * @param template - Template string with {{variable}} placeholders
   * @param variables - Object containing variable values
   * @returns Rendered template string
   */
  render(template: string, variables: Record<string, any> = {}): string {
    if (!template) {
      return '';
    }

    // Replace {{variable}} with values
    return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      const value = variables[key];
      
      // Return the value if it exists and is not null/undefined
      if (value !== null && value !== undefined) {
        return String(value);
      }
      
      // Return empty string if variable is not found
      return match;
    });
  }

  /**
   * Extracts all variable names from a template
   * @param template - Template string
   * @returns Array of variable names found in template
   */
  extractVariables(template: string): string[] {
    const matches = template.match(/\{\{(\w+)\}\}/g);
    if (!matches) {
      return [];
    }
    
    return matches.map(match => match.replace(/[{}]/g, ''));
  }

  /**
   * Validates that all required variables are provided
   * @param template - Template string
   * @param variables - Provided variables
   * @returns true if all variables are provided
   */
  validateVariables(template: string, variables: Record<string, any>): boolean {
    const required = this.extractVariables(template);
    return required.every(key => variables[key] !== null && variables[key] !== undefined);
  }
}

