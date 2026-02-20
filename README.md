# Media URL Grabber

A lightweight WordPress plugin that allows you to quickly select media files in the Media Library and instantly grab, preview, and copy their URLs.

## Features

- 🎯 Select multiple media files from the Media Library
- 🔗 Instantly grab and copy media URLs
- 👁️ Preview media before copying
- ⚡ Lightweight and fast
- 🎨 Clean admin interface integration
- 📱 Works with media library grid and modal views

## Requirements

- WordPress 5.0 or higher
- PHP 7.2 or higher
- jQuery (included with WordPress)

## Installation

1. Download the plugin or clone the repository into your `wp-content/plugins/` directory:
   ```bash
   git clone https://github.com/codesandideas/media-url-grabber.git wp-content/plugins/media-url-grabber
   ```

2. Navigate to the plugin directory:
   ```bash
   cd wp-content/plugins/media-url-grabber
   ```

3. Activate the plugin through the WordPress admin panel:
   - Go to **Plugins** → **Installed Plugins**
   - Find **Media URL Grabber**
   - Click **Activate**

## Usage

1. Go to **Media Library** in your WordPress admin
2. Select one or more media files
3. Use the Media URL Grabber interface to:
   - Preview the selected media
   - Copy URLs to your clipboard
   - Use the URLs in your content

The plugin also works within the media modal when inserting media into posts/pages.

## Development

### Project Structure

```
media-url-grabber/
├── media-url-grabber.php    # Main plugin file
├── assets/
│   ├── admin.css            # Admin styles
│   └── admin.js             # Admin functionality
├── .gitignore
└── README.md
```

### Building and Development

The plugin uses vanilla JavaScript and WordPress native APIs. No build process is required.

#### Dependencies

- jQuery (WordPress core)
- WordPress Media Views API
- WordPress REST API (for future enhancements)

### Code Standards

The plugin follows WordPress coding standards. Use the following tools for validation:

```bash
# PHP CodeSniffer (requires WordPress Coding Standards)
phpcs
```

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a new branch (`git checkout -b feature/your-feature`)
3. Make your changes
4. Commit your changes (`git commit -am 'Add new feature'`)
5. Push to the branch (`git push origin feature/your-feature`)
6. Create a Pull Request

## License

This plugin is licensed under the terms of the GPL v2 or later. See LICENSE for more information.

## Support

For issues, feature requests, or support, please visit the repository's [issue tracker](https://github.com/codesandideas/media-url-grabber/issues).

## Authors

- **Adwants** - Main development

---

**Plugin URI:** https://adwants.in  
**Author:** Adwants  
**Version:** 1.0.0
