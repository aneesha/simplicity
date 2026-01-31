import { describe, it, expect, beforeEach } from 'vitest';
import { TemplateEngine } from '../src/template-engine.js';

describe('TemplateEngine', () => {
  let engine: TemplateEngine;

  beforeEach(() => {
    engine = new TemplateEngine();
  });

  describe('register and render', () => {
    it('should register and render a simple template', () => {
      engine.register('hello', '<h1>{{ title }}</h1>');
      const result = engine.render('hello', { title: 'Hello World' });
      expect(result).toBe('<h1>Hello World</h1>');
    });

    it('should render with no context', () => {
      engine.register('static', '<p>Static content</p>');
      expect(engine.render('static')).toBe('<p>Static content</p>');
    });

    it('should auto-escape HTML by default', () => {
      engine.register('escape', '{{ content }}');
      const result = engine.render('escape', { content: '<script>alert("xss")</script>' });
      expect(result).toContain('&lt;script&gt;');
      expect(result).not.toContain('<script>');
    });

    it('should allow raw output with safe filter', () => {
      engine.register('raw', '{{ content | safe }}');
      const result = engine.render('raw', { content: '<b>bold</b>' });
      expect(result).toBe('<b>bold</b>');
    });

    it('should throw for non-existent template', () => {
      expect(() => engine.render('nonexistent')).toThrow('Template "nonexistent" not found');
    });
  });

  describe('has and remove', () => {
    it('should check if template exists', () => {
      expect(engine.has('test')).toBe(false);
      engine.register('test', 'content');
      expect(engine.has('test')).toBe(true);
    });

    it('should remove a template', () => {
      engine.register('test', 'content');
      engine.remove('test');
      expect(engine.has('test')).toBe(false);
    });
  });

  describe('template inheritance', () => {
    it('should support extends and block', () => {
      engine.register('base', '<html><body>{% block content %}default{% endblock %}</body></html>');
      engine.register('page', '{% extends "base" %}{% block content %}<h1>Page</h1>{% endblock %}');

      const result = engine.render('page');
      expect(result).toBe('<html><body><h1>Page</h1></body></html>');
    });

    it('should support multiple blocks', () => {
      engine.register('layout', '{% block header %}Header{% endblock %} | {% block body %}Body{% endblock %}');
      engine.register('child', '{% extends "layout" %}{% block header %}Custom Header{% endblock %}{% block body %}Custom Body{% endblock %}');

      const result = engine.render('child');
      expect(result).toBe('Custom Header | Custom Body');
    });

    it('should use default block content when not overridden', () => {
      engine.register('base', '{% block title %}Default Title{% endblock %} | {% block content %}{% endblock %}');
      engine.register('child', '{% extends "base" %}{% block content %}Hello{% endblock %}');

      const result = engine.render('child');
      expect(result).toBe('Default Title | Hello');
    });

    it('should support three-level inheritance', () => {
      engine.register('root', '<div>{% block main %}root{% endblock %}</div>');
      engine.register('middle', '{% extends "root" %}{% block main %}<section>{% block inner %}middle{% endblock %}</section>{% endblock %}');
      engine.register('leaf', '{% extends "middle" %}{% block inner %}leaf content{% endblock %}');

      const result = engine.render('leaf');
      expect(result).toBe('<div><section>leaf content</section></div>');
    });
  });

  describe('includes', () => {
    it('should support include', () => {
      engine.register('nav', '<nav>Navigation</nav>');
      engine.register('page', '{% include "nav" %}<main>Content</main>');

      const result = engine.render('page');
      expect(result).toBe('<nav>Navigation</nav><main>Content</main>');
    });

    it('should pass context to included templates', () => {
      engine.register('greeting', '<span>Hello {{ name }}</span>');
      engine.register('page', '{% include "greeting" %}');

      const result = engine.render('page', { name: 'World' });
      expect(result).toBe('<span>Hello World</span>');
    });
  });

  describe('filters', () => {
    it('should support built-in filters', () => {
      engine.register('test', '{{ name | upper }}');
      expect(engine.render('test', { name: 'hello' })).toBe('HELLO');
    });

    it('should support custom filters', () => {
      engine.addFilter('reverse', (str: unknown) => {
        return String(str).split('').reverse().join('');
      });
      engine.register('test', '{{ word | reverse }}');
      expect(engine.render('test', { word: 'hello' })).toBe('olleh');
    });
  });

  describe('globals', () => {
    it('should make globals available in all templates', () => {
      engine.addGlobal('siteName', 'MySite');
      engine.register('test', '{{ siteName }}');
      expect(engine.render('test')).toBe('MySite');
    });
  });

  describe('renderString', () => {
    it('should render a template string directly', () => {
      const result = engine.renderString('<p>{{ msg }}</p>', { msg: 'hi' });
      expect(result).toBe('<p>hi</p>');
    });
  });

  describe('control structures', () => {
    it('should support for loops', () => {
      engine.register('list', '{% for item in items %}<li>{{ item }}</li>{% endfor %}');
      const result = engine.render('list', { items: ['a', 'b', 'c'] });
      expect(result).toBe('<li>a</li><li>b</li><li>c</li>');
    });

    it('should support conditionals', () => {
      engine.register('cond', '{% if show %}visible{% else %}hidden{% endif %}');
      expect(engine.render('cond', { show: true })).toBe('visible');
      expect(engine.render('cond', { show: false })).toBe('hidden');
    });

    it('should support macros', () => {
      engine.register('macros', '{% macro button(label) %}<button>{{ label }}</button>{% endmacro %}{{ button("Click") }}');
      expect(engine.render('macros')).toBe('<button>Click</button>');
    });
  });
});
