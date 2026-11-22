# Sourced only by check.sh. Child build/test shells keep their ordinary node command.
if [[ ${CHECK_SHARD+x} ]]; then
  if [[ ! $CHECK_SHARD =~ ^([1-9][0-9]?)/([1-9][0-9]?)$ ]] || (( BASH_REMATCH[1] > BASH_REMATCH[2] || BASH_REMATCH[2] > 64 )); then
    echo 'Invalid CHECK_SHARD: expected i/n with 1 <= i <= n <= 64' >&2
    return 2
  fi
  _check_shard_index=${BASH_REMATCH[1]}
  _check_shard_total=${BASH_REMATCH[2]}
  node(){
    local checksum assigned status
    checksum=$({
      printf '%s\0' "$@"
      printf '%s\0' "${SEED+set}:${SEED-}" "${TEAM+set}:${TEAM-}" "${ACT+set}:${ACT-}" "${W+set}:${W-}" "${QUICK+set}:${QUICK-}" "${STRICT+set}:${STRICT-}" "${LONG_PLAY+set}:${LONG_PLAY-}" "${SKIP_RULE_CHECK+set}:${SKIP_RULE_CHECK-}"
    } | cksum) || return 2
    checksum=${checksum%% *}
    [[ $checksum =~ ^[0-9]+$ ]] || { echo 'Cannot calculate check shard' >&2; return 2; }
    assigned=$(( checksum % _check_shard_total + 1 ))
    if (( assigned != _check_shard_index )); then
      printf 'CHECK_SHARD %s ASSIGNED-OTHER[%s/%s]:' "$CHECK_SHARD" "$assigned" "$_check_shard_total"; printf ' %q' "$@"; printf '\n'
      return 0
    fi
    printf 'CHECK_SHARD %s EXECUTED:' "$CHECK_SHARD"; printf ' %q' "$@"; printf '\n'
    if command node "$@"; then
      return 0
    else
      status=$?
      printf 'CHECK_SHARD %s FAILED_EXIT[%s]:' "$CHECK_SHARD" "$status" >&2; printf ' %q' "$@" >&2; printf '\n' >&2
      return "$status"
    fi
  }
  export -n -f node
fi
