/* global wp, jQuery, MUG_CONFIG */
(function ($, wp) {
    'use strict';

    if (!wp || !wp.media) return;

    /* ─── Helpers ─────────────────────────────────────── */
    function esc(text) {
        return $('<div>').text(text || '').html();
    }

    function copyText(text, $btn, label) {
        if (!text) return;
        navigator.clipboard
            .writeText(text)
            .then(function () {
                $btn.text('✓ Copied').addClass('mug-copied');
                setTimeout(function () { $btn.text(label).removeClass('mug-copied'); }, 2000);
            })
            .catch(function () {
                var ta = document.createElement('textarea');
                ta.value = text;
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
                $btn.text('✓ Copied').addClass('mug-copied');
                setTimeout(function () { $btn.text(label).removeClass('mug-copied'); }, 2000);
            });
    }

    /* ─── Core MUG object ─────────────────────────────── */
    var MUG = {
        $panel:     null,
        $count:     null,
        $list:      null,
        selBound:   false,
        frameBound: false,

        /* Build panel once and attach to body */
        createPanel: function () {
            var html =
                '<div id="mug-panel" role="complementary" aria-label="URL Grabber">' +
                '  <div class="mug-handle" id="mug-handle"><span class="mug-handle-icon"></span></div>' +
                '  <div class="mug-header">' +
                '    <div class="mug-title-group">' +
                '      <svg class="mug-logo" viewBox="0 0 24 24" fill="none">' +
                '        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
                '        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
                '      </svg>' +
                '      <span class="mug-title">URL Grabber</span>' +
                '    </div>' +
                '    <div class="mug-header-actions">' +
                '      <span id="mug-count" class="mug-count-badge">0 selected</span>' +
                '      <button id="mug-copy-all" class="mug-action-btn" title="Copy all active URLs">Copy All</button>' +
                '      <button id="mug-close" class="mug-close-btn" aria-label="Close">✕</button>' +
                '    </div>' +
                '  </div>' +
                '  <div id="mug-list" class="mug-list">' + MUG.emptyHTML() + '</div>' +
                '</div>';

            $('body').append(html);

            this.$panel = $('#mug-panel');
            this.$count = $('#mug-count');
            this.$list  = $('#mug-list');

            var self = this;

            $('#mug-close').on('click', function () {
                self.$panel.removeClass('mug-open');
            });

            // Copy All — only collects URLs from currently ACTIVE (visible) rows
            $('#mug-copy-all').on('click', function () {
                var urls = [];
                // Active size rows (images)
                self.$list.find('.mug-size-url-row:not(.mug-row-hidden) .mug-url-text').each(function () {
                    urls.push($(this).text());
                });
                // Single-URL rows (non-images)
                self.$list.find('.mug-single-url-row .mug-url-text').each(function () {
                    urls.push($(this).text());
                });
                if (!urls.length) return;
                copyText(urls.join('\n'), $(this), 'Copy All');
            });

            this.initDrag();
        },

        emptyHTML: function () {
            return '<div class="mug-empty">' +
                '<svg viewBox="0 0 24 24" fill="none" style="width: 10px"><path d="M4 16l4.586-4.586a2 2 0 0 1 2.828 0L16 16m-2-2 1.586-1.586a2 2 0 0 1 2.828 0L20 14M8 12a2 2 0 1 1 0-4 2 2 0 0 1 0 4z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
                '<p>Select media files to see their URLs here</p>' +
                '</div>';
            return '';
        },

        initDrag: function () {
            var $panel  = this.$panel;
            var dragging = false, startY, startH;

            $('#mug-handle').on('mousedown', function (e) {
                dragging = true;
                startY   = e.clientY;
                startH   = $panel.outerHeight();
                $('body').css('user-select', 'none');
            });
            $(document).on('mousemove', function (e) {
                if (!dragging) return;
                var newH = Math.max(120, Math.min(window.innerHeight * 0.85, startH + (startY - e.clientY)));
                $panel.css('height', newH + 'px');
            });
            $(document).on('mouseup', function () {
                if (dragging) { dragging = false; $('body').css('user-select', ''); }
            });
        },

        /* Render URL list from selection */
        renderURLs: function (selection) {
            var self  = this;
            var count = selection ? selection.length : 0;
            this.$count.text(count + ' selected');

            if (!count) {
                this.$list.html(MUG.emptyHTML());
                return;
            }

            /* ── Pass 1: collect unique size keys across all images ── */
            var uniqueKeys  = ['full'];
            var keySet      = { full: true };
            var hasImages   = false;

            selection.each(function (model) {
                if (model.get('type') !== 'image') return;
                hasImages = true;
                $.each(model.get('sizes') || {}, function (sizeName, sd) {
                    if (sd && sd.url && sizeName !== 'full' && !keySet[sizeName]) {
                        keySet[sizeName] = true;
                        uniqueKeys.push(sizeName);
                    }
                });
            });

            /* ── Global chip bar (only when multiple images or >1 size) ── */
            var globalBar = '';
            if (hasImages) {
                globalBar =
                    '<div class="mug-global-bar">' +
                    '<span class="mug-global-label">All images</span>' +
                    '<div class="mug-size-chips">';
                $.each(uniqueKeys, function (i, key) {
                    globalBar +=
                        '<button class="mug-size-chip mug-global-chip' + (key === 'full' ? ' mug-chip-active' : '') + '" ' +
                        'data-global-size="' + esc(key) + '">' +
                        esc(key) +
                        '</button>';
                });
                globalBar += '</div></div>';
            }

            /* ── Pass 2: build per-item HTML ── */
            var html    = '';
            var itemIdx = 0;

            selection.each(function (model) {
                var url     = model.get('url')  || model.get('guid') || '';
                var name    = model.get('filename') || model.get('title') || 'Untitled';
                var type    = model.get('type')    || '';
                var subtype = model.get('subtype') || '';
                var sizes   = model.get('sizes')   || {};
                var id      = 'mug-item-' + (itemIdx++);

                /* Thumbnail */
                var thumb;
                if (type === 'image') {
                    var tUrl = (sizes.thumbnail && sizes.thumbnail.url) ||
                               (sizes.medium    && sizes.medium.url)    || url;
                    thumb = '<img class="mug-thumb" src="' + esc(tUrl) + '" alt="" loading="lazy">';
                } else {
                    thumb = '<div class="mug-thumb mug-thumb-icon"><span>' +
                            esc((subtype || type || 'file').toUpperCase()) + '</span></div>';
                }

                var chipsHtml   = '';
                var urlRowsHtml = '';

                if (type === 'image') {
                    /* Build size list: full first, then registered sizes */
                    var allSizes = [{
                        key: 'full', label: 'full', url: url,
                        width: model.get('width') || '', height: model.get('height') || ''
                    }];
                    $.each(sizes, function (sizeName, sd) {
                        if (!sd || !sd.url || sizeName === 'full') return;
                        allSizes.push({ key: sizeName, label: sizeName, url: sd.url,
                                        width: sd.width || '', height: sd.height || '' });
                    });

                    /* Per-item chips — active state mirrors global bar on render */
                    chipsHtml = '<div class="mug-size-chips mug-item-chips">';
                    $.each(allSizes, function (i, s) {
                        var dim      = (s.width && s.height) ? s.width + '×' + s.height : '';
                        var isActive = keySet[s.key] && $('.mug-global-chip[data-global-size="' + s.key + '"]').hasClass('mug-chip-active');
                        /* On first render global chips aren't in DOM yet; default: full active, rest inactive */
                        isActive = (s.key === 'full');
                        chipsHtml +=
                            '<button class="mug-size-chip' + (isActive ? ' mug-chip-active' : '') + '" ' +
                            'data-item="' + id + '" data-size-key="' + esc(s.key) + '">' +
                            esc(s.label) +
                            (dim ? '<span class="mug-chip-dim">' + dim + '</span>' : '') +
                            '</button>';
                    });
                    chipsHtml += '</div>';

                    /* URL rows */
                    urlRowsHtml = '<div class="mug-size-url-rows">';
                    $.each(allSizes, function (i, s) {
                        urlRowsHtml +=
                            '<div class="mug-url-row mug-size-url-row' + (s.key === 'full' ? '' : ' mug-row-hidden') + '" ' +
                            'data-item="' + id + '" data-size-key="' + esc(s.key) + '">' +
                            '<span class="mug-size-tag">' + esc(s.label) + '</span>' +
                            '<code class="mug-url-text">' + esc(s.url) + '</code>' +
                            '<button class="mug-copy-btn" data-url="' + esc(s.url) + '">Copy</button>' +
                            '</div>';
                    });
                    urlRowsHtml += '</div>';

                } else {
                    urlRowsHtml =
                        '<div class="mug-url-row mug-single-url-row">' +
                        '<code class="mug-url-text">' + esc(url) + '</code>' +
                        '<button class="mug-copy-btn" data-url="' + esc(url) + '">Copy</button>' +
                        '</div>';
                }

                html +=
                    '<div class="mug-item" id="' + id + '">' +
                    '<div class="mug-item-thumb">' + thumb + '</div>' +
                    '<div class="mug-item-body">' +
                    '<div class="mug-item-name" title="' + esc(name) + '">' + esc(name) + '</div>' +
                    chipsHtml + urlRowsHtml +
                    '</div>' +
                    '</div>';
            });

            this.$list.html(globalBar + html);

            /* ── Global chip: toggle all items for that size ── */
            this.$list.find('.mug-global-chip').on('click', function () {
                var $chip    = $(this);
                var sizeKey  = $chip.data('global-size');
                var activate = !$chip.hasClass('mug-chip-active');

                $chip.toggleClass('mug-chip-active', activate);

                /* Sync all matching per-item chips */
                self.$list.find('.mug-item-chips .mug-size-chip[data-size-key="' + sizeKey + '"]')
                    .toggleClass('mug-chip-active', activate);

                /* Show / hide all matching URL rows */
                self.$list.find('.mug-size-url-row[data-size-key="' + sizeKey + '"]')
                    .toggleClass('mug-row-hidden', !activate);
            });

            /* ── Per-item chip: toggle only that item's row ── */
            this.$list.find('.mug-item-chips .mug-size-chip').on('click', function () {
                var $chip    = $(this);
                var itemId   = $chip.data('item');
                var sizeKey  = $chip.data('size-key');
                var activate = !$chip.hasClass('mug-chip-active');

                $chip.toggleClass('mug-chip-active', activate);

                self.$list.find('.mug-size-url-row[data-item="' + itemId + '"][data-size-key="' + sizeKey + '"]')
                    .toggleClass('mug-row-hidden', !activate);

                /* Reflect state in global chip:
                   if ALL per-item chips for this size agree, sync the global chip */
                var total    = self.$list.find('.mug-item-chips .mug-size-chip[data-size-key="' + sizeKey + '"]').length;
                var activeN  = self.$list.find('.mug-item-chips .mug-size-chip[data-size-key="' + sizeKey + '"].mug-chip-active').length;
                self.$list.find('.mug-global-chip[data-global-size="' + sizeKey + '"]')
                    .toggleClass('mug-chip-active',  activeN === total)
                    .toggleClass('mug-chip-partial', activeN > 0 && activeN < total);
            });

            /* ── Copy buttons ── */
            this.$list.find('.mug-copy-btn').on('click', function () {
                copyText($(this).data('url'), $(this), 'Copy');
            });
        },

        /* Bind to WP media selection events */
        bindSelection: function () {
            if (this.selBound) return;
            var state = wp.media.frame && wp.media.frame.state();
            if (!state) return;

            var selection = state.get('selection');
            if (!selection) return;

            var self = this;
            this.selBound = true;

            selection.on('add remove reset', function () {
                self.renderURLs(selection);
                if (selection.length && !self.$panel.hasClass('mug-open')) {
                    self.$panel.addClass('mug-open');
                }
            });

            this.renderURLs(selection);
        },

        /* Hook into WP media frame lifecycle */
        bindToFrame: function () {
            if (this.frameBound) return;
            this.frameBound = true;

            var self  = this;
            var frame = wp.media.frame;

            frame.on('content:render:browse', function () {
                setTimeout(function () {
                    self.injectToolbarButton();
                    self.bindSelection();
                }, 150);
            });

            setTimeout(function () {
                self.injectToolbarButton();
                self.bindSelection();
            }, 300);
        },

        injectToolbarButton: function () {
            if ($('#mug-toolbar-btn').length) return;

            var self = this;
            var $btn = $(
                '<button id="mug-toolbar-btn" class="button mug-toolbar-btn">' +
                '<svg viewBox="0 0 24 24" fill="none" width="13" height="13"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
                'URL Grabber</button>'
            );

            $btn.on('click', function (e) {
                e.preventDefault();
                self.$panel.toggleClass('mug-open');
            });

            var $target = $('.media-toolbar-secondary').first();
            if ($target.length) $target.append($btn);
        },

        init: function () {
            var self = this;
            this.createPanel();

            var attempts = 0;
            var poll = setInterval(function () {
                attempts++;
                if (wp.media.frame) {
                    clearInterval(poll);
                    self.bindToFrame();
                } else if (attempts > 60) {
                    clearInterval(poll);
                }
            }, 200);
        }
    };

    /* ─── Boot ─────────────────────────────────────────── */
    $(function () {
        if (
            typeof pagenow !== 'undefined' && pagenow === 'upload' ||
            window.location.pathname.indexOf('upload.php') !== -1 ||
            wp.media
        ) {
            MUG.init();
        }
    });

}(jQuery, wp));
