(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Humanizer = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const PHRASE_REPLACEMENTS = [
    // Overused AI transitions (placed before meta-commentary so replacements aren't re-matched)
    { pattern: /\bfurthermore,\s*/gi, options: { natural: ['plus, ', 'also, ', 'on top of that, '], casual: ['plus, ', 'and ', 'also, '], professional: ['additionally, ', 'also, '], academic: ['in addition, ', 'moreover, '], concise: ['also, '] } },
    { pattern: /\bmoreover,\s*/gi, options: { natural: ['besides, ', 'what is more, ', 'and '], casual: ['on top of that, ', 'plus, '], professional: ['in addition, ', 'also, '], academic: ['in addition, ', 'further, '], concise: ['also, '] } },
    { pattern: /\badditionally,\s*/gi, options: { natural: ['beyond that, ', 'also, ', 'plus, '], casual: ['also, ', 'and ', 'plus, '], professional: ['also, ', 'in addition, '], academic: ['in addition, ', 'also, '], concise: ['also, '] } },
    { pattern: /\bconsequently,\s*/gi, options: { natural: ['so ', 'as a result, ', 'because of that, '], casual: ['so ', 'that means '], professional: ['as a result, ', 'therefore, '], academic: ['as a result, ', 'accordingly, '], concise: ['so '] } },
    { pattern: /\bnevertheless,\s*/gi, options: { natural: ['still, ', 'even so, ', 'yet '], casual: ['still, ', 'even so, '], professional: ['still, ', 'however, '], academic: ['still, ', 'even so, '], concise: ['still, '] } },
    { pattern: /\bnonetheless,\s*/gi, options: { natural: ['still, ', 'even so, '], casual: ['still, ', 'anyway, '], professional: ['still, ', 'however, '], academic: ['even so, ', 'still, '], concise: ['still, '] } },
    { pattern: /\bnotably,\s*/gi, options: { natural: ['in particular, ', 'especially ', ''], casual: ['especially ', ''], professional: ['particularly, ', 'in particular, '], academic: ['in particular, '], concise: [''] } },

    // Filler openings and meta-commentary
    { pattern: /\bin today's fast-paced world,?\s*/gi, options: { natural: ['Today, ', 'These days, ', ''], casual: ['Right now, ', 'These days, ', ''], professional: ['Today, ', 'Currently, ', ''], academic: ['Increasingly, ', 'Currently, ', ''], concise: ['Today, ', ''] } },
    { pattern: /\bin the ever-evolving landscape of\b/gi, options: { natural: ['in', 'across', 'with'], casual: ['in', 'around'], professional: ['across', 'in'], academic: ['within the field of', 'across'], concise: ['in'] } },
    { pattern: /\bin today's digital age,?\s*/gi, options: { natural: ['Online today, ', 'Nowadays, ', ''], casual: ['These days, ', ''], professional: ['Today, ', ''], academic: ['In the current digital context, ', ''], concise: [''] } },
    { pattern: /\bit is important to note that\b/gi, options: { natural: ['keep in mind that', 'worth noting,', ''], casual: ['keep in mind,', 'just note that', ''], professional: ['note that', 'importantly,'], academic: ['it should be noted that', 'importantly,'], concise: ['note that', ''] } },
    { pattern: /\bit is worth noting that\b/gi, options: { natural: ['worth noting,', 'also,', ''], casual: ['by the way,', 'just remember,', ''], professional: ['note that', 'importantly,'], academic: ['importantly,'], concise: [''] } },
    { pattern: /\bneedless to say,?\s*/gi, options: { natural: ['obviously, ', 'of course, ', ''], casual: ['of course, ', ''], professional: ['clearly, ', ''], academic: ['evidently, ', ''], concise: [''] } },
    { pattern: /\bultimately,?\s*/gi, options: { natural: ['in the end, ', 'at the end of the day, ', ''], casual: ['in the end, ', ''], professional: ['overall, ', 'in the end, '], academic: ['ultimately, ', 'in sum, '], concise: [''] } },
    { pattern: /\bin conclusion,?\s*/gi, options: { natural: ['to wrap up, ', 'overall, ', 'all in all, '], casual: ['so overall, ', 'to wrap things up, ', ''], professional: ['in summary, ', 'overall, '], academic: ['in summary, ', 'taken together, '], concise: ['overall, ', ''] } },
    { pattern: /\bto summarize,?\s*/gi, options: { natural: ['in short, ', 'overall, '], casual: ['basically, ', 'long story short, '], professional: ['in brief, ', 'to sum up, '], academic: ['in sum, '], concise: ['in short, '] } },

    // AI buzzwords & inflated verbs/adjectives
    { pattern: /\bdelve(?:s|d|ing)? into\b/gi, options: { natural: ['explore', 'look into', 'dig into'], casual: ['dig into', 'check out', 'get into'], professional: ['examine', 'explore', 'review'], academic: ['examine', 'investigate', 'analyze'], concise: ['explore', 'check'] } },
    { pattern: /\butilize(?:s|d)?\b/gi, options: { natural: ['use'], casual: ['use'], professional: ['use'], academic: ['use', 'apply'], concise: ['use'] } },
    { pattern: /\butilizing\b/gi, options: { natural: ['using'], casual: ['using'], professional: ['using'], academic: ['using', 'applying'], concise: ['using'] } },
    { pattern: /\bleverage(?:s|d)?\b/gi, options: { natural: ['use', 'make the most of', 'rely on'], casual: ['use', 'tap into'], professional: ['use', 'apply', 'build on'], academic: ['use', 'draw on'], concise: ['use'] } },
    { pattern: /\bleveraging\b/gi, options: { natural: ['using', 'relying on'], casual: ['using', 'tapping into'], professional: ['using', 'building on'], academic: ['using', 'drawing on'], concise: ['using'] } },
    { pattern: /\bseamless(?:ly)?\b/gi, options: { natural: ['smooth', 'effortless'], casual: ['smooth', 'easy'], professional: ['smooth', 'clean'], academic: ['consistent', 'smooth'], concise: ['smooth'] } },
    { pattern: /\bcomprehensive\b/gi, options: { natural: ['full', 'thorough', 'complete'], casual: ['full', 'complete'], professional: ['thorough', 'complete'], academic: ['thorough', 'detailed'], concise: ['full'] } },
    { pattern: /\brobust\b/gi, options: { natural: ['strong', 'reliable', 'solid'], casual: ['solid', 'strong'], professional: ['reliable', 'strong'], academic: ['reliable', 'rigorous'], concise: ['strong'] } },
    { pattern: /\bparamount\b/gi, options: { natural: ['essential', 'key', 'critical'], casual: ['super important', 'key'], professional: ['essential', 'critical'], academic: ['central', 'critical'], concise: ['key'] } },
    { pattern: /\bpivotal\b/gi, options: { natural: ['key', 'central', 'major'], casual: ['huge', 'key'], professional: ['key', 'central'], academic: ['central', 'decisive'], concise: ['key'] } },
    { pattern: /\bunderscores?\b/gi, options: { natural: ['highlights', 'shows', 'points to'], casual: ['shows', 'proves'], professional: ['highlights', 'demonstrates'], academic: ['demonstrates', 'highlights'], concise: ['shows'] } },
    { pattern: /\bunderscoring\b/gi, options: { natural: ['showing', 'highlighting'], casual: ['showing'], professional: ['highlighting', 'showing'], academic: ['demonstrating', 'highlighting'], concise: ['showing'] } },
    { pattern: /\bfoster(?:s|ed|ing)?\b/gi, options: { natural: ['build', 'encourage', 'support'], casual: ['build', 'spark'], professional: ['encourage', 'support', 'build'], academic: ['promote', 'support'], concise: ['build'] } },
    { pattern: /\bembark(?:s|ed|ing)? on (?:a |the |this )?journey\b/gi, options: { natural: ['take this step', 'start out', 'begin'], casual: ['start out', 'make this move'], professional: ['begin this transition', 'take this step'], academic: ['undertake this shift', 'begin'], concise: ['start'] } },
    { pattern: /\btapestry of\b/gi, options: { natural: ['mix of', 'blend of'], casual: ['mix of'], professional: ['mix of', 'range of'], academic: ['combination of', 'array of'], concise: ['mix of'] } },
    { pattern: /\btestament to\b/gi, options: { natural: ['proof of', 'sign of'], casual: ['proof of'], professional: ['evidence of', 'reflection of'], academic: ['evidence of'], concise: ['proof of'] } },
    { pattern: /\brevolutionize(?:s|d)?\b/gi, options: { natural: ['reshape', 'change', 'transform'], casual: ['shake up', 'change'], professional: ['transform', 'modernize'], academic: ['transform', 'substantially alter'], concise: ['change'] } },
    { pattern: /\bgame-changer\b/gi, options: { natural: ['major shift', 'big step forward'], casual: ['huge deal', 'big shift'], professional: ['major advantage', 'breakthrough'], academic: ['significant shift'], concise: ['major shift'] } },
    { pattern: /\bcutting-edge\b/gi, options: { natural: ['modern', 'latest', 'advanced'], casual: ['brand-new', 'modern'], professional: ['modern', 'advanced'], academic: ['current', 'advanced'], concise: ['modern'] } },
    { pattern: /\bmyriad(?: of)?\b/gi, options: { natural: ['many', 'plenty of', 'a wide range of'], casual: ['tons of', 'lots of', 'plenty of'], professional: ['many', 'numerous'], academic: ['numerous', 'a wide range of'], concise: ['many'] } },
    { pattern: /\ba plethora of\b/gi, options: { natural: ['plenty of', 'many', 'a lot of'], casual: ['tons of', 'lots of'], professional: ['many', 'numerous'], academic: ['numerous', 'a wide array of'], concise: ['many'] } },
    { pattern: /\bfacilitate(?:s|d)?\b/gi, options: { natural: ['help', 'support', 'make easier'], casual: ['help with', 'make easier'], professional: ['enable', 'support'], academic: ['enable', 'support'], concise: ['help'] } },
    { pattern: /\bin order to\b/gi, options: { natural: ['to'], casual: ['to'], professional: ['to'], academic: ['to', 'in order to'], concise: ['to'] } },
    { pattern: /\bdue to the fact that\b/gi, options: { natural: ['because', 'since'], casual: ['because', 'since'], professional: ['because'], academic: ['because'], concise: ['because'] } },
    { pattern: /\bin light of the fact that\b/gi, options: { natural: ['since', 'given that'], casual: ['since'], professional: ['given that', 'since'], academic: ['given that'], concise: ['since'] } },
    { pattern: /\ba wide range of\b/gi, options: { natural: ['many different', 'all kinds of', 'various'], casual: ['all sorts of', 'lots of'], professional: ['a variety of', 'many'], academic: ['various', 'diverse'], concise: ['various'] } },
    { pattern: /\bplays? a crucial role in\b/gi, options: { natural: ['plays a big part in', 'is central to', 'is key to'], casual: ['plays a huge part in', 'is key to'], professional: ['is central to', 'plays a major role in'], academic: ['is central to', 'plays a significant role in'], concise: ['is key to', 'helps drive'] } },
    { pattern: /\bplays? a key role in\b/gi, options: { natural: ['is central to', 'plays a big part in'], casual: ['is big for', 'helps with'], professional: ['is key to', 'supports'], academic: ['is central to'], concise: ['is key to'] } },
    { pattern: /\bmeticulously\b/gi, options: { natural: ['carefully', 'closely'], casual: ['carefully'], professional: ['carefully', 'thoroughly'], academic: ['carefully', 'systematically'], concise: ['carefully'] } },
    { pattern: /\bintricate\b/gi, options: { natural: ['complex', 'detailed'], casual: ['tricky', 'detailed'], professional: ['complex', 'detailed'], academic: ['complex', 'detailed'], concise: ['complex'] } },
    { pattern: /\bholistic\b/gi, options: { natural: ['whole-picture', 'broad', 'complete'], casual: ['big-picture', 'full'], professional: ['end-to-end', 'complete'], academic: ['integrated', 'broad'], concise: ['complete'] } },
    { pattern: /\bsynergy\b/gi, options: { natural: ['teamwork', 'combined effect'], casual: ['teamwork', 'good fit'], professional: ['alignment', 'collaboration'], academic: ['interaction', 'combined effect'], concise: ['teamwork'] } },
    { pattern: /\bstreamline(?:s|d)?\b/gi, options: { natural: ['simplify', 'speed up'], casual: ['simplify', 'clean up'], professional: ['simplify', 'improve'], academic: ['simplify', 'refine'], concise: ['simplify'] } }
  ];

  const CONTRACTION_PAIRS = [
    [/\bdo not\b/gi, "don't"],
    [/\bdoes not\b/gi, "doesn't"],
    [/\bdid not\b/gi, "didn't"],
    [/\bcannot\b/gi, "can't"],
    [/\bcan not\b/gi, "can't"],
    [/\bwill not\b/gi, "won't"],
    [/\bwould not\b/gi, "wouldn't"],
    [/\bcould not\b/gi, "couldn't"],
    [/\bshould not\b/gi, "shouldn't"],
    [/\bis not\b/gi, "isn't"],
    [/\bare not\b/gi, "aren't"],
    [/\bwas not\b/gi, "wasn't"],
    [/\bwere not\b/gi, "weren't"],
    [/\bhave not\b/gi, "haven't"],
    [/\bhas not\b/gi, "hasn't"],
    [/\bit is\b/gi, "it's"],
    [/\bthat is\b/gi, "that's"],
    [/\bthere is\b/gi, "there's"],
    [/\bthey are\b/gi, "they're"],
    [/\bwe are\b/gi, "we're"],
    [/\byou are\b/gi, "you're"],
    [/\bI am\b/g, "I'm"],
    [/\bwe will\b/gi, "we'll"],
    [/\byou will\b/gi, "you'll"],
    [/\bthey will\b/gi, "they'll"]
  ];

  const EXPANSION_PAIRS = [
    [/\bdon't\b/gi, 'do not'],
    [/\bdoesn't\b/gi, 'does not'],
    [/\bdidn't\b/gi, 'did not'],
    [/\bcan't\b/gi, 'cannot'],
    [/\bwon't\b/gi, 'will not'],
    [/\bwouldn't\b/gi, 'would not'],
    [/\bcouldn't\b/gi, 'could not'],
    [/\bshouldn't\b/gi, 'should not'],
    [/\bisn't\b/gi, 'is not'],
    [/\baren't\b/gi, 'are not'],
    [/\bwasn't\b/gi, 'was not'],
    [/\bweren't\b/gi, 'were not'],
    [/\bhaven't\b/gi, 'have not'],
    [/\bhasn't\b/gi, 'has not'],
    [/\bit's\b/gi, 'it is'],
    [/\bthat's\b/gi, 'that is'],
    [/\bthere's\b/gi, 'there is'],
    [/\bthey're\b/gi, 'they are'],
    [/\bwe're\b/gi, 'we are'],
    [/\byou're\b/gi, 'you are']
  ];

  const AI_MARKER_PATTERNS = [
    /\bdelve(?:s|d|ing)?\b/gi,
    /\butilize(?:s|d|ing)?\b/gi,
    /\bleverage(?:s|d|ing)?\b/gi,
    /\bfurthermore\b/gi,
    /\bmoreover\b/gi,
    /\badditionally\b/gi,
    /\bin conclusion\b/gi,
    /\bin today's (?:fast-paced|digital)\b/gi,
    /\bever-evolving\b/gi,
    /\bit is (?:important|worth) (?:to note|noting) that\b/gi,
    /\bcomprehensive\b/gi,
    /\bseamless(?:ly)?\b/gi,
    /\bparamount\b/gi,
    /\bpivotal\b/gi,
    /\brobust\b/gi,
    /\btapestry\b/gi,
    /\btestament to\b/gi,
    /\bunderscores?\b/gi,
    /\bfoster(?:s|ed|ing)?\b/gi,
    /\bembark on\b/gi,
    /\brevolutionize(?:s|d)?\b/gi,
    /\bcutting-edge\b/gi,
    /\bmyriad\b/gi,
    /\bplethora\b/gi,
    /\bfacilitate(?:s|d)?\b/gi,
    /\bholistic\b/gi,
    /\bmeticulously\b/gi,
    /\bcrucial role\b/gi
  ];

  function hashString(str) {
    let hash = 2166136261;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function matchCase(source, replacement) {
    if (!replacement) return '';
    if (source === source.toUpperCase() && /[A-Z]/.test(source)) {
      return replacement.toUpperCase();
    }
    const firstChar = source.charAt(0);
    if (firstChar === firstChar.toUpperCase() && firstChar !== firstChar.toLowerCase()) {
      return replacement.charAt(0).toUpperCase() + replacement.slice(1);
    }
    return replacement;
  }

  function pickOption(options, seed) {
    if (!options || options.length === 0) return '';
    return options[seed % options.length];
  }

  function applyPhraseReplacements(text, tone, strength, variant) {
    let result = text;
    let step = 0;
    const baseSeed = hashString(text.slice(0, 120)) + variant * 31;

    for (const rule of PHRASE_REPLACEMENTS) {
      const choices = rule.options[tone] || rule.options.natural;
      if (!choices) continue;

      result = result.replace(rule.pattern, (match) => {
        // In light mode, preserve some non-egregious phrasing ~35% of the time
        if (strength === 'light' && ((baseSeed + step) % 3 === 0)) {
          step++;
          return match;
        }
        const replacement = pickOption(choices, baseSeed + step + variant);
        step++;
        if (replacement === '') return '';
        return matchCase(match, replacement);
      });
    }

    return result;
  }

  function applyContractions(text, tone, strength) {
    if (tone === 'academic') {
      let out = text;
      for (const [pattern, replacement] of EXPANSION_PAIRS) {
        out = out.replace(pattern, (m) => matchCase(m, replacement));
      }
      return out;
    }

    const shouldContract =
      tone === 'casual' ||
      tone === 'natural' ||
      tone === 'concise' ||
      (tone === 'professional' && strength !== 'light');

    if (!shouldContract) return text;

    let out = text;
    for (const [pattern, replacement] of CONTRACTION_PAIRS) {
      out = out.replace(pattern, (m) => matchCase(m, replacement));
    }
    return out;
  }

  function fixArticleAgreement(text) {
    // Fix "a/an" mismatches introduced by replacements
    return text.replace(/\b(a|an)\s+([a-zA-Z]+)/gi, (match, article, nextWord) => {
      const isUpperArticle = article === 'A' || article === 'An';
      const lowerNext = nextWord.toLowerCase();
      const vowelSound = /^[aeiou]/.test(lowerNext) && !/^(use|user|uni|eu|one|once)/.test(lowerNext);
      const correct = vowelSound ? 'an' : 'a';
      if (article.toLowerCase() === correct) return match;
      return (isUpperArticle ? correct.charAt(0).toUpperCase() + correct.slice(1) : correct) + ' ' + nextWord;
    });
  }

  function varySentenceRhythm(paragraph, tone, strength, variant) {
    if (!paragraph.trim()) return paragraph;

    // Split into sentences conservatively
    const rawSentences = paragraph.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [paragraph];
    const processed = [];

    for (let i = 0; i < rawSentences.length; i++) {
      let s = rawSentences[i].trim();
      if (!s) continue;

      // Capitalize first letter of sentence after empty phrase removals
      s = s.replace(/^([a-z])/, (c) => c.toUpperCase());

      // Split long compound AI sentences in balanced/strong modes
      const wordCount = s.split(/\s+/).length;
      const canSplit = strength === 'strong' || (strength === 'balanced' && wordCount >= 14);

      if (canSplit && tone !== 'academic') {
        // Split "; however, " or "; therefore, "
        if (/;\s*(?:however|therefore|instead|meanwhile),\s+/i.test(s)) {
          const parts = s.split(/;\s*(?:however|therefore|instead|meanwhile),\s+/i);
          if (parts.length === 2 && parts[0].split(/\s+/).length >= 5) {
            const connector = ((i + variant) % 2 === 0) ? 'Still, ' : 'Even so, ';
            processed.push(parts[0].trim() + '.');
            processed.push(connector + parts[1].trim().replace(/^[a-z]/, (c) => c.toLowerCase()));
            continue;
          }
        }

        // Split ", which " when clause is long
        const whichMatch = s.match(/^(.{35,}?),\s+which\s+(.{18,})([.!?])$/i);
        if (whichMatch) {
          const lead = ((i + variant) % 2 === 0) ? 'That ' : 'This ';
          processed.push(whichMatch[1].trim() + '.');
          processed.push(lead + whichMatch[2].trim() + whichMatch[3]);
          continue;
        }
      }

      // Concise mode trims extra filler adverbs
      if (tone === 'concise' || strength === 'strong') {
        s = s
          .replace(/\b(?:very|really|quite|essentially|basically|actually|significantly|substantially)\s+/gi, '')
          .replace(/\s{2,}/g, ' ');
      }

      processed.push(s);
    }

    // Occasionally join two very short consecutive sentences in balanced/strong casual/natural modes
    if ((tone === 'natural' || tone === 'casual') && strength !== 'light' && processed.length >= 3) {
      const merged = [];
      let i = 0;
      while (i < processed.length) {
        const curr = processed[i];
        const next = processed[i + 1];
        if (
          next &&
          curr.endsWith('.') &&
          curr.split(/\s+/).length <= 7 &&
          next.split(/\s+/).length <= 8 &&
          ((i + variant) % 3 === 1)
        ) {
          const joined =
            curr.slice(0, -1) +
            ', and ' +
            next.charAt(0).toLowerCase() +
            next.slice(1);
          merged.push(joined);
          i += 2;
        } else {
          merged.push(curr);
          i += 1;
        }
      }
      return merged.join(' ');
    }

    return processed.join(' ');
  }

  function cleanupFormatting(text) {
    return text
      .replace(/[ \t]+/g, ' ')
      .replace(/\s+([,.;:!?])/g, '$1')
      .replace(/,\s*,+/g, ',')
      .replace(/:\s*,/g, ':')
      .replace(/([.!?])\s*([a-z])/g, (_, p, ch) => p + ' ' + ch.toUpperCase())
      .replace(/^([a-z])/gm, (c) => c.toUpperCase())
      .trim();
  }

  function humanize(input, options = {}) {
    if (!input || !input.trim()) return '';

    const tone = options.tone || 'natural';
    const strength = options.strength || 'balanced';
    const variant = Number.isInteger(options.variant) ? options.variant : 0;

    // Preserve paragraph breaks
    const paragraphs = input.split(/\n\s*\n/);
    const outParagraphs = paragraphs.map((para) => {
      let text = para;
      text = applyPhraseReplacements(text, tone, strength, variant);
      text = applyContractions(text, tone, strength);
      text = varySentenceRhythm(text, tone, strength, variant);
      text = fixArticleAgreement(text);
      text = cleanupFormatting(text);
      return text;
    });

    return outParagraphs.filter(Boolean).join('\n\n');
  }

  function estimateAiScore(text) {
    if (!text || !text.trim()) {
      return { score: 0, label: 'None' };
    }

    const words = text.trim().split(/\s+/);
    const wordCount = words.length;
    if (wordCount < 5) {
      return { score: 15, label: 'Low' };
    }

    // 1. Cliché & buzzword marker count
    let markerHits = 0;
    for (const pattern of AI_MARKER_PATTERNS) {
      const matches = text.match(pattern);
      if (matches) markerHits += matches.length;
    }
    const markerDensity = (markerHits / Math.max(wordCount / 25, 1)) * 22;

    // 2. Sentence length uniformity (burstiness check)
    const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
    let uniformityPenalty = 0;
    if (sentences.length >= 3) {
      const lengths = sentences.map((s) => s.split(/\s+/).length);
      const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
      const variance = lengths.reduce((sum, len) => sum + Math.pow(len - mean, 2), 0) / lengths.length;
      const stdDev = Math.sqrt(variance);
      // Low variation (< 4 words stdDev) looks robotic
      if (stdDev < 3.5 && mean > 10) uniformityPenalty = 24;
      else if (stdDev < 5.5 && mean > 10) uniformityPenalty = 12;
    }

    // 3. Contraction scarcity in longer prose
    const contractionMatches = text.match(/\b\w+'(?:t|s|re|ve|ll|d|m)\b/gi) || [];
    const noContractionsPenalty = wordCount > 35 && contractionMatches.length === 0 ? 14 : 0;

    // 4. Formal transition starters
    const formalStarts = text.match(/(?:^|[.!?]\s+)(?:Furthermore|Moreover|Additionally|Consequently|Nevertheless|Nonetheless|Notably|Ultimately|In conclusion),/g) || [];
    const formalStartPenalty = formalStarts.length * 10;

    const raw = Math.round(Math.min(96, Math.max(8, 12 + markerDensity + uniformityPenalty + noContractionsPenalty + formalStartPenalty)));
    const label = raw >= 60 ? 'High' : raw >= 32 ? 'Medium' : 'Low';
    return { score: raw, label };
  }

  return {
    humanize,
    estimateAiScore
  };
}));
