<?php
// ABS PATH
if (!defined('ABSPATH')) {exit;}

/**
 * Pro calls bpgpb_fs()->set_basename() when it is activated while this plugin is
 * active (and skips its own code in that request). This stand-in answers that call
 * and does nothing: both plugins stay active, and from the next request Pro loads
 * first, so this plugin stands aside (embed-google-photos.php) and only Pro runs.
 */
final class Bpgpb_Pro_Handover {
    public function set_basename($is_premium = true, $file = '') {
    }
}

function bpgpb_fs() {
    static $handover = null;
    if (null === $handover) {
        $handover = new Bpgpb_Pro_Handover();
    }
    return $handover;
}
