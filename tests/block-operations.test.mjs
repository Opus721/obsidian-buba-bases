import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planBodyMarkdown } from '../src/model/body-attachments.mjs';
import {
  adjacentMove,
  blockRemoval,
  markdownBlockAt,
  moveMarkdownBlock,
} from '../src/model/released-markdown-blocks.mjs';

function block(doc, label) {
  const pos = typeof label === 'number' ? label : doc.indexOf(label);
  assert.ok(pos >= 0, String(label));
  const found = markdownBlockAt(doc, pos);
  assert.ok(found, String(label));
  return found;
}

function text(doc, label) {
  const { from, to } = block(doc, label);
  return doc.slice(from, to);
}

function changed(doc, change) {
  assert.ok(change);
  return doc.slice(0, change.from) + change.insert + doc.slice(change.to);
}

const objectLines = [
  ['[[note|Child]]', 'embed'],
  ['[[Plan.base#All|Plan]]', 'embed'],
  ['![[Plans _Q1_.base#Next|Q1]]', 'embed'],
  ['![[pixel.png|72]]', 'image'],
  ['[[attachments/report-1|Report]]', 'embed'],
  ['![[attachments/opaque-media]]', 'embed'],
  ['![[attachments/image.png|80]]', 'image'],
  ['[Report](attachments/report-1)', 'embed'],
  ['[**Report**](<attachments/nested/report-1>)', 'embed'],
  ['![Preview](attachments/opaque-image)', 'image'],
];

test('a standalone wiki or portable attachment owns exactly one line between paragraphs', () => {
  for (const [line, kind] of objectLines) {
    const doc = ['Before', line, 'After'].join('\n');
    const source = block(doc, line);
    assert.equal(source.kind, kind, line);
    assert.equal(doc.slice(source.from, source.to), line);
    assert.equal(changed(doc, blockRemoval(doc, source)), 'Before\n\nAfter');
    const moved = moveMarkdownBlock(doc, source, block(doc, 'Before'), 'before');
    const result = changed(doc, moved);
    assert.equal(markdownBlockAt(result, moved.movedFrom)?.kind, kind);
    assert.equal(text(result, line), line);
    assert.equal(text(result, 'Before'), 'Before');
    assert.equal(text(result, 'After'), 'After');
    if (line.includes('attachments/')) {
      const refs = planBodyMarkdown(doc, 'Fixture').refs;
      assert.equal(refs.length, 1, line);
      assert.deepEqual(planBodyMarkdown(result, 'Fixture').refs, refs);
    }
  }
});

test('prose, nonportable links, indirect references and unsafe attachment paths are ordinary paragraphs', () => {
  for (const line of [
    'See [[Plan.base]] here',
    'See [Report](attachments/report-1) here',
    '[[one]] and [[two]]',
    '[One](attachments/a) [Two](attachments/b)',
    '[Report](https://example.org/attachments/report-1)',
    '[Report](../attachments/report-1)',
    '[Report](/attachments/report-1)',
    '[Report](Attachments/report-1)',
    '[Report](attachments/../file)',
    '[Report](attachments/./file)',
    '[Report](attachments//file)',
    '[Report](attachments/%2E%2E/file)',
    '[Report](attachments/file?query)',
    '[Report](attachments/file#anchor)',
    '[Report](attachments%2Ffile)',
    '[Report](<attachments/file)',
    '[Report](attachments/file>)',
    '[Report](note.md)',
  ]) {
    const doc = 'Before\n' + line + '\nAfter';
    assert.equal(block(doc, line).kind, 'paragraph', line);
    assert.equal(text(doc, line), doc, line);
  }
  const reference = 'Before\n[Report][ref]\nAfter\n\n[ref]: attachments/report-1';
  assert.equal(block(reference, '[Report]').kind, 'paragraph');
  assert.equal(markdownBlockAt(reference, reference.indexOf('[ref]:')), null);
});

test('multiline inline markup keeps a wiki-looking line inside its enclosing paragraph', () => {
  const link = '[[attachments/file]]';
  const markup = [
    ['[caption', 'end](https://example.org)'],
    ['[caption  ', 'end](https://example.org)'],
    ['*emphasis', 'end*'],
    ['**strong', 'end**'],
    ['~~strikethrough', 'end~~'],
    ['[*nested emphasis', 'end*](https://example.org)'],
    ['`code', 'end`'],
  ];
  for (const eol of ['\n', '\r\n']) {
    for (const [start, end] of markup) {
      const inline = [start, link, end].join(eol);
      const doc = [inline, '', '# Neighbor'].join(eol);
      const source = block(doc, link);
      assert.equal(source.kind, 'paragraph', start);
      assert.equal(text(doc, link), inline, start);
      const lookalike = { from: doc.indexOf(link), to: doc.indexOf(link) + link.length, kind: 'embed', depth: 0 };
      assert.equal(blockRemoval(doc, lookalike), null, start);
      assert.equal(adjacentMove(doc, lookalike, 1), null, start);
      const moved = changed(doc, adjacentMove(doc, source, 1));
      assert.equal(moved, ['# Neighbor', '', inline].join(eol));
      assert.equal(text(moved, link), inline);
    }
  }
});

test('closed adjacent inline markup and list indentation leave independent attachment lines movable', () => {
  const link = '[[attachments/file]]';
  const inlineNeighbors = ['*before*  ', link, '**after**'].join('\n');
  assert.equal(block(inlineNeighbors, link).kind, 'embed');
  assert.equal(changed(inlineNeighbors, blockRemoval(inlineNeighbors, block(inlineNeighbors, link))),
    '*before*  \n\n**after**');

  const nested = ['- parent', '  - child', '    before', '    ' + link, '    after'].join('\n');
  const source = block(nested, link);
  assert.equal(source.kind, 'embed');
  assert.equal(source.parentFrom, block(nested, 'child').from);
  assert.equal(text(nested, link), '    ' + link);
  const result = changed(nested, adjacentMove(nested, source, 1));
  assert.ok(result.indexOf('after') < result.indexOf(link));
  assert.equal(block(result, link).parentFrom, block(result, 'child').from);
});

test('adjacent menu moves round-trip across blank lines and preserve list subtrees', () => {
  const link = '[[attachments/report-1|Report]]';
  for (const eol of ['\n', '\r\n']) {
    const tree = ['- Parent', '  - Child', '    Wrapped text'].join(eol);
    for (const [rows, neighbor] of [
      [['Before', '', link, '', 'After', '', '![[gone.base]]'], 'After'],
      [[link, '', tree], tree],
    ]) {
      const doc = rows.join(eol);
      const down = changed(doc, adjacentMove(doc, block(doc, link), 1));
      assert.ok(down.indexOf(neighbor) < down.indexOf(link));
      assert.equal(changed(down, adjacentMove(down, block(down, link), -1)), doc);
      if (eol === '\r\n') assert.doesNotMatch(down.replaceAll('\r\n', ''), /[\r\n]/);
    }
    const doc = ['- Parent', '  - [x] First', '    - Child', '  - [ ] Second', '- Other'].join(eol);
    const down = changed(doc, adjacentMove(doc, block(doc, 'First'), 1));
    assert.equal(down, ['- Parent', '  - [ ] Second', '  - [x] First', '    - Child', '- Other'].join(eol));
    assert.equal(block(down, 'Child').parentFrom, block(down, 'First').from);
    assert.equal(block(down, 'First').parentFrom, block(down, 'Parent').from);
    assert.equal(changed(down, adjacentMove(down, block(down, 'First'), -1)), doc);
  }
});

test('adjacent move inserts a separator if a direct swap would capture a free paragraph', () => {
  const doc = '- List\n# Middle\nNext paragraph';
  const result = changed(doc, adjacentMove(doc, block(doc, 'Middle'), 1));
  assert.equal(result, '- List\n\nNext paragraph\n# Middle');
  assert.equal(block(result, 'Next paragraph').depth, 0);
  assert.equal(text(result, 'Next paragraph'), 'Next paragraph');
});

test('removal keeps structural separators and can remove neighboring extra blank lines', () => {
  for (const eol of ['\n', '\r\n', '\r']) {
    const doc = ['- List', '# Middle', 'Next paragraph'].join(eol);
    const result = changed(doc, blockRemoval(doc, block(doc, 'Middle')));
    assert.equal(result, ['- List', '', 'Next paragraph'].join(eol));
    assert.equal(block(result, 'Next paragraph').depth, 0);
    const extra = ['- List', '', '', 'Next paragraph'].join(eol);
    const needed = '- List'.length + eol.length;
    assert.equal(block(extra, needed).separator, true);
    assert.equal(blockRemoval(extra, block(extra, needed)), null);
    assert.equal(adjacentMove(extra, block(extra, needed), 1), null);
    assert.equal(changed(extra, blockRemoval(extra, block(extra, needed + eol.length))), result);
  }
});

test('removing one list item includes its own children and preserves sibling and outer blocks', () => {
  const doc = '- Parent\n  - First\n    - Inner\n  - Next\n- Tail\n\nAfter';
  const source = block(doc, 'First');
  assert.equal(text(doc, 'First'), '  - First\n    - Inner');
  const result = changed(doc, blockRemoval(doc, source));
  assert.equal(result, '- Parent\n  - Next\n- Tail\n\nAfter');
  assert.equal(block(result, 'Next').parentFrom, block(result, 'Parent').from);
  assert.equal(block(result, 'Tail').depth, 0);
  assert.equal(block(result, 'After').depth, 0);
  assert.equal(blockRemoval(doc, { ...source, to: source.to - 1 }), null);
});

test('an attachment nested in a list is removable independently of its enclosing item', () => {
  const doc = '- Parent\n  Intro\n\n  [Report](attachments/file)\n\n  Ending\n- Other';
  const source = block(doc, 'Report');
  assert.equal(source.kind, 'embed');
  assert.equal(source.parentFrom, block(doc, 'Parent').from);
  const result = changed(doc, blockRemoval(doc, source));
  assert.equal(result, '- Parent\n  Intro\n\n  Ending\n- Other');
  assert.equal(block(result, 'Ending').parentFrom, block(result, 'Parent').from);
  assert.equal(block(result, 'Other').depth, 0);
});

test('removing one attachment occurrence preserves other links to the same member', () => {
  const compact = '[First](attachments/shared)';
  const other = '![[attachments/shared|Second]]';
  const doc = ['# Title', compact, other, 'After'].join('\n');
  const result = changed(doc, blockRemoval(doc, block(doc, compact)));
  assert.equal(result, ['# Title', other, 'After'].join('\n'));
  assert.deepEqual(
    planBodyMarkdown(result, 'Fixture').refs.map(({ member, label, embed }) => ({ member, label, embed })),
    [{ member: 'attachments/shared', label: 'Second', embed: true }],
  );
});

test('code fences, indented code and multiline inline code never expose literal attachment links', () => {
  const fixture = '[Literal](attachments/file)';
  const fenced = ['~~~md', fixture, '![[attachments/a.png]]', '~~~'].join('\n');
  const doc = ['---', 'title: private', '---', '', '# Heading', '', fenced, '', 'After'].join('\n');
  assert.equal(block(doc, fixture).kind, 'code');
  assert.equal(text(doc, fixture), fenced);
  const moved = changed(doc, adjacentMove(doc, block(doc, fixture), 1));
  assert.equal(text(moved, fixture), fenced);
  assert.ok(moved.startsWith('---\ntitle: private\n---\n'));
  assert.equal(planBodyMarkdown(moved, 'Fixture').refs.length, 0);
  const removed = changed(doc, blockRemoval(doc, block(doc, fixture)));
  assert.equal(removed, '---\ntitle: private\n---\n\n# Heading\n\nAfter');
  assert.equal(block('    ' + fixture, fixture).kind, 'code');
  assert.equal(block('Intro `before\n' + fixture + '\nafter` tail', fixture).kind, 'paragraph');
  const nested = '- Parent\n  ~~~md\n  ' + fixture + '\n  ~~~\n- Other';
  assert.equal(block(nested, fixture).kind, 'code');
  assert.equal(planBodyMarkdown(nested, 'Fixture').refs.length, 0);
});

test('forbidden or unchanged moves return null without disturbing protection or siblings', () => {
  const doc = '---\nkey: value\n---\n\n## First\n\n[ref]: /somewhere\n\n## Last';
  assert.equal(adjacentMove(doc, block(doc, 'First'), -1), null);
  assert.equal(adjacentMove(doc, block(doc, 'First'), 1), null);
  assert.equal(adjacentMove(doc, block(doc, 'Last'), 1), null);
  assert.equal(adjacentMove(doc, block(doc, 'First'), 0), null);
  assert.equal(blockRemoval(doc, { from: 0, to: 17, kind: 'paragraph' }), null);
  const nested = '- Parent\n  - First\n  - Last\n- Other';
  assert.equal(adjacentMove(nested, block(nested, 'First'), -1), null);
  assert.equal(adjacentMove(nested, block(nested, 'Last'), 1), null);
  assert.equal(adjacentMove('same\n\nsame', block('same\n\nsame', 'same'), 1), null);
  const staleSource = block(doc, 'Last');
  assert.equal(adjacentMove(doc + ' revised', staleSource, -1), null);
  assert.equal(blockRemoval(doc + ' revised', staleSource), null);
});

test('removal preserves CRLF, including both characters when deleting the final empty editor line', () => {
  const compact = '[[attachments/note]]';
  const doc = ['Before', compact, 'After'].join('\r\n');
  assert.equal(changed(doc, blockRemoval(doc, block(doc, compact))), 'Before\r\n\r\nAfter');
  const separated = ['Before', '', compact, '', '# After', ''].join('\r\n');
  const middle = changed(separated, blockRemoval(separated, block(separated, compact)));
  assert.equal(middle, 'Before\r\n\r\n# After\r\n');
  assert.equal(changed(middle, blockRemoval(middle, block(middle, middle.length))), 'Before\r\n\r\n# After');
});
