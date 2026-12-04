import re

with open('items.css', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace from .wiki-list { to the @media block ending
old_pattern = r'\.wiki-list \{[\s\S]*?@media \(max-width: 640px\) \{[\s\S]*?\.wiki-item \{[\s\S]*?grid-template-columns: 1fr;[\s\S]*?\}\s*\}'

new_css = '''.wiki-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}

.wiki-card {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--panel);
  text-decoration: none;
  color: inherit;
  transition: border-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
}

.wiki-card:hover {
  border-color: var(--accent);
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  text-decoration: none;
}

.wiki-card-icon-wrap {
  flex: 0 0 56px;
  width: 56px;
  height: 56px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.wiki-card-icon {
  width: 48px;
  height: 48px;
  object-fit: contain;
  image-rendering: auto;
}

.wiki-card-body {
  flex: 1;
  min-width: 0;
}

.wiki-card-name {
  font-weight: 700;
  font-size: 0.95rem;
  color: var(--text);
  overflow-wrap: anywhere;
  margin-bottom: 4px;
}

.wiki-card-sub {
  font-size: 0.78rem;
  color: #aeb9c8;
  margin-bottom: 6px;
  overflow-wrap: anywhere;
}

.wiki-card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 6px;
}

.wiki-card-tag {
  font-size: 0.65rem;
  letter-spacing: 0.3px;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.02);
  color: #aeb9c8;
}

.wiki-card-meta {
  font-size: 0.72rem;
  color: #8a94a6;
  overflow-wrap: anywhere;
}

.wiki-empty {
  margin-top: 26px;
  padding: 26px;
  text-align: center;
  color: var(--muted);
  border: 1px dashed var(--line);
  border-radius: 10px;
  font-size: 0.9rem;
}

.wiki-empty[hidden] {
  display: none;
}

@media (max-width: 640px) {
  .wiki-list {
    grid-template-columns: 1fr;
  }
  .wiki-card {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .wiki-card-icon-wrap {
    width: 64px;
    height: 64px;
  }
  .wiki-card-icon {
    width: 56px;
    height: 56px;
  }
  .wiki-card-tags {
    justify-content: center;
  }
}'''

# Find start and end positions
start_idx = content.find('.wiki-list {')
end_idx = content.find('@media (max-width: 640px)')
if end_idx != -1:
    # Find the closing brace of the media query
    brace_count = 0
    i = end_idx
    while i < len(content):
        if content[i] == '{':
            brace_count += 1
        elif content[i] == '}':
            brace_count -= 1
            if brace_count == 0:
                end_idx = i + 1
                break
        i += 1

new_content = content[:start_idx] + new_css + content[end_idx:]

with open('items.css', 'w', encoding='utf-8') as f:
    f.write(new_content)

print('Done')