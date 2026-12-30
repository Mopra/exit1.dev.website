---
title: "Which Plugin Update Broke My WordPress Site?"
author: "Morten Pradsgaard"
category: "incident"
excerpt: "How to find out what changed on a WordPress site and when, get the site back, and go back to an older plugin version without losing data."
date: "2026-12-30"
seoTitle: "Which Plugin Update Broke My WordPress Site?"
metaDescription: "Find which plugin update broke your WordPress site: read the mails, turn on the debug log, match the times, then go back to the old version with a backup first."
---

# Which Plugin Update Broke My WordPress Site?

**Look in the mailbox of the site's admin address first.** WordPress often sends two useful mails there: one that names the plugin with the error, and one that lists the plugins it updated by itself.

Nothing there? Then you need two times: when the site broke, and when each plugin changed. This page shows how to find both, and how to get the site back.

## If the site is down now

1. **Read the mails.** [See what to look for](#1-read-the-two-mails-from-wordpress).
2. **Make a backup** of files and database, broken as it is. You may need it.
3. **Turn off the plugin you suspect.** If the site comes back, leave it off while you find out more.
4. **Can't log in?** [Turn plugins off from outside](#turn-off-a-plugin-without-logging-in).

Does the page say "Briefly unavailable for scheduled maintenance"? Then an update may have stopped halfway. WordPress says to [delete the file `.maintenance`](https://developer.wordpress.org/advanced-administration/wordpress/common-errors/) in the main folder of the site.

## 1. Read the two mails from WordPress

**The mail about a critical error.** When a plugin or theme causes a fatal error, WordPress [sends a mail to the admin address](https://make.wordpress.org/core/2019/04/16/fatal-error-recovery-mode-in-5-2/). It has a link to recovery mode. There, the broken plugin is paused only in the browser where you opened the link, so you can log in, read the error and fix it. Your visitors still see the broken site until you do.

By default this mail comes [at most once a day](https://developer.wordpress.org/reference/classes/wp_recovery_mode/get_email_rate_limit/). It goes to the address under Settings, General, unless someone set [another one in `wp-config.php`](https://developer.wordpress.org/reference/classes/wp_recovery_mode_email_service/get_recovery_mode_email_address/). On a client site, that is often the client or an old colleague. Ask them.

**The mail about automatic updates.** WordPress also [sends a mail when plugins or themes updated by themselves](https://wordpress.org/documentation/article/plugins-themes-auto-updates/). It names each plugin, and [normally the version before and after](https://developer.wordpress.org/reference/classes/wp_automatic_updater/send_plugin_theme_email/). The time of the mail is close to the time of the update.

No mail does not prove that nothing happened. The site may be unable to send mail, or a plugin may have turned these mails off.

## 2. Find out when it broke

- **An uptime monitor** has the time of the first failed check. With a check every 5 minutes, the real time can be up to 5 minutes earlier.
- **The access log at your host** shows every visit. Look for the first line with status 500.
- **People.** "The form worked at ten" is a useful time too.

Write the time down with its time zone. Server logs are often in UTC, while WordPress shows the time zone of the site.

## 3. Find out what changed before that

WordPress shows which version of a plugin you have now. It does not show a history of when each one was updated. These places help:

- **The update mail** from step 1.
- **An activity log**, if one was installed before the problem. [Simple History](https://wordpress.org/plugins/simple-history/) is a free one. It records plugin, theme and WordPress updates, and by default keeps 30 days. A log you install today can't tell you about yesterday.
- **The care tool or host panel** you use for updates. Many keep their own log.
- **The dates of the plugin folders** in `wp-content/plugins`, seen over SFTP. A new version puts new files there, so the date is a good hint. Moving the site or restoring a backup can change it too.
- **Your colleagues.** Someone may have changed a setting, a snippet or the PHP version, and not a plugin at all.

Now put the times next to each other. An update two minutes before the first error is where to look first. **It is still not proof.** The site can also fail because of the server, the database or a visitor peak at the same time.

## 4. Let the error log name the file

The error itself often says where it happened. Ask your host if there is a PHP error log. If not, WordPress can write one. Put this in `wp-config.php`, [above the line that says to stop editing](https://developer.wordpress.org/advanced-administration/debug/debug-wordpress/):

```php
define( 'WP_DEBUG', true );
define( 'WP_DEBUG_LOG', true );
define( 'WP_DEBUG_DISPLAY', false );
```

If `WP_DEBUG` is there already, change that line instead of adding a second one. Open the broken page once, then read `wp-content/debug.log`. A path tells you a lot:

```text
PHP Fatal error: ... in /wp-content/plugins/some-plugin/includes/file.php on line 120
```

The folder after `plugins/` is where it went wrong. It can still be a clash between two plugins, so check the times as well.

**Turn it off again when you are done.** WordPress [does not recommend these settings on a live site](https://developer.wordpress.org/advanced-administration/debug/debug-wordpress/), and the log can hold details that are not for others. You can also give `WP_DEBUG_LOG` a full path outside the public folder. Delete the log file afterwards.

## 5. Test your suspect

Do this on a copy of the site if you have one. Turn off the plugin you suspect, and load the page that failed.

- **It works again:** turn the plugin on. If it fails again, you have your answer.
- **It still fails:** turn it on again and try the next one. WordPress gives the same advice: [turn plugins off one at a time](https://wordpress.org/documentation/article/manage-plugins/) until you find it.

Start with what changed last, not with the letter A.

### Turn off a plugin without logging in

With SFTP or the file manager of your host, rename the folder of that one plugin in `wp-content/plugins`, for example to `some-plugin-off`. WordPress can't find it any more, so it does not load it. To turn off all of them, [rename the whole `plugins` folder](https://developer.wordpress.org/advanced-administration/wordpress/common-errors/). Give the folder its old name back when you are done. You may have to turn the plugins on again by hand.

With [WP-CLI](https://developer.wordpress.org/cli/commands/plugin/deactivate/) it is one line:

```bash
wp plugin deactivate some-plugin --skip-plugins --skip-themes
```

The two options at the end keep the broken plugin from stopping the command too.

## 6. Go back to the old version, with a backup first

**Back up the files and the database before you go back.** [They are two separate things](https://developer.wordpress.org/advanced-administration/security/backup/), and you need both. An update can also [change the plugin's tables in the database](https://developer.wordpress.org/plugins/creating-tables-with-plugins/). The old version may not understand the new tables, and going back does not undo them. Read the changelog, and be extra careful with shops, bookings and memberships.

Then pick one way:

- **By hand.** Open the page of the plugin on wordpress.org and choose Advanced View. There you find a list of [previous versions](https://wordpress.org/plugins/classic-editor/advanced/) to download. Upload the zip under Plugins, Add New, and let WordPress replace the current one.
- **With WP-CLI.** This [installs one exact version over the current one](https://developer.wordpress.org/cli/commands/plugin/install/):

```bash
wp plugin install some-plugin --version=1.2.3 --force
```

- **With a plugin.** [WP Rollback](https://wordpress.org/plugins/wp-rollback/) does it from the Plugins page, for plugins from wordpress.org. Its makers also say to test on a copy first.

A paid plugin that is not on wordpress.org has its old versions at the seller, or in your backup.

**Then turn off automatic updates for that plugin**, or the same version comes back. An old version is a short stop, not a home. It may lack security fixes, and WordPress itself warns against old versions on live sites. Tell the maker of the plugin what you found, and update when it is fixed.

## Doesn't WordPress undo bad updates by itself?

Sometimes. Since version 6.6, WordPress [puts the old version back](https://make.wordpress.org/core/2024/06/25/wordpress-6-6-field-guide/) when an automatic plugin update causes a fatal error. It finds out by [opening the home page once](https://make.wordpress.org/core/2024/04/19/merge-proposal-rollback-auto-update/) after the update.

So it can miss an error that only shows in the checkout, or a page that opens but looks wrong.

## Make it easy to find next time

- **Update one plugin at a time**, or a few, and look at the site after each. Ten at once gives you ten suspects.
- **Try it on a staging copy first** if the site earns money. Many hosts make one with a button.
- **Choose automatic updates [plugin by plugin](https://wordpress.org/documentation/article/plugins-themes-auto-updates/).** Leave them on for small plugins that close security holes. Do the big ones, such as the shop and the page builder, by hand. But then really do them.
- **Keep a log of updates.** Install an activity log now, before you need it.
- **Send the admin mails to someone who reads them.**
- **Back up every night**, and try a restore once.
- **Have something outside the site look at it**, so you know the minute it broke, and not the day after.

## Our WordPress plugin

*We make exit1.dev, so this part is about our own product. Everything above works without it.*

exit1 checks your site from outside and mails you when it is down. We are making a WordPress plugin for it, and it is not out yet. It keeps a list of plugin, theme and WordPress updates on your site. For each time the site failed in the last 7 days, it shows what changed just before. Not every failed check sends an alert, because a single one can be a short hiccup. The plugin does not say what the cause was. It does the step of putting the times next to each other for you. The list stays on your site and is never sent anywhere. The plugin sends no downtime alerts itself. Those come from exit1.

It can't look back to before you turned it on, and you have to be able to log in to read it. [Read what it does, and see whether it is out](/wordpress).

The checks don't need a plugin. The Free plan has 50 monitors with a check every 5 minutes, and needs no card. [Make a free account](https://app.exit1.dev/sign-up?ref=blog&ref_c=blog_wordpress_update).

## FAQ

### Can I see when a WordPress plugin was last updated?

Not in the list of plugins. Look for the mail about automatic updates, an activity log, or the date of the plugin's folder over SFTP.

### Is it safe to go back to an older plugin version?

For a short time, with a backup of files and database. An old version may lack security fixes, and it may not fit a database that the new version changed.

### The site broke, but no plugin was updated. What now?

Look at the PHP error log first. Then ask your host if they changed the PHP version or had trouble with the server. A full disk, an expired domain or a broken SSL certificate can also take a site down.

The WordPress pages linked here were read on 30 December 2026.
