import { Test, TestingModule } from '@nestjs/testing';
import { TemplateService } from '@/service/notification/template.service';

describe('TemplateService', () => {
  let service: TemplateService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TemplateService],
    }).compile();

    service = module.get<TemplateService>(TemplateService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('render', () => {
    it('should render template with variables', () => {
      const template = 'Hello {{name}}, your order {{orderId}} is ready!';
      const variables = { name: 'John Doe', orderId: 'ORD-12345' };
      const result = service.render(template, variables);
      expect(result).toBe('Hello John Doe, your order ORD-12345 is ready!');
    });

    it('should handle missing variables by leaving placeholder', () => {
      const template = 'Hello {{name}}, your order {{orderId}} is ready!';
      const variables = { name: 'John Doe' };
      const result = service.render(template, variables);
      expect(result).toBe('Hello John Doe, your order {{orderId}} is ready!');
    });

    it('should handle empty template', () => {
      const result = service.render('');
      expect(result).toBe('');
    });

    it('should handle template with no variables', () => {
      const template = 'Hello World!';
      const result = service.render(template);
      expect(result).toBe('Hello World!');
    });

    it('should handle numeric variables', () => {
      const template = 'You have {{count}} messages';
      const variables = { count: 5 };
      const result = service.render(template, variables);
      expect(result).toBe('You have 5 messages');
    });

    it('should handle null and undefined variables', () => {
      const template = 'Hello {{name}}';
      const result1 = service.render(template, { name: null });
      const result2 = service.render(template, { name: undefined });
      expect(result1).toBe('Hello {{name}}');
      expect(result2).toBe('Hello {{name}}');
    });
  });

  describe('extractVariables', () => {
    it('should extract all variables from template', () => {
      const template = 'Hello {{name}}, your order {{orderId}} is ready!';
      const variables = service.extractVariables(template);
      expect(variables).toEqual(['name', 'orderId']);
    });

    it('should return empty array for template with no variables', () => {
      const template = 'Hello World!';
      const variables = service.extractVariables(template);
      expect(variables).toEqual([]);
    });

    it('should handle duplicate variables', () => {
      const template = 'Hello {{name}}, hello again {{name}}';
      const variables = service.extractVariables(template);
      expect(variables).toEqual(['name', 'name']);
    });
  });

  describe('validateVariables', () => {
    it('should return true when all variables are provided', () => {
      const template = 'Hello {{name}}, your order {{orderId}} is ready!';
      const variables = { name: 'John', orderId: 'ORD-123' };
      const result = service.validateVariables(template, variables);
      expect(result).toBe(true);
    });

    it('should return false when variables are missing', () => {
      const template = 'Hello {{name}}, your order {{orderId}} is ready!';
      const variables = { name: 'John' };
      const result = service.validateVariables(template, variables);
      expect(result).toBe(false);
    });

    it('should return true for template with no variables', () => {
      const template = 'Hello World!';
      const variables = {};
      const result = service.validateVariables(template, variables);
      expect(result).toBe(true);
    });
  });
});

