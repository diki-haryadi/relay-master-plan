package store

import (
	"context"
	"errors"
	"time"

	"github.com/redis/go-redis/v9"
)

// RedisSessions is a Redis-backed session store.
type RedisSessions struct {
	rdb *redis.Client
	ttl time.Duration
}

// NewRedisSessions connects to Redis and returns a session store.
func NewRedisSessions(ctx context.Context, url string) (*RedisSessions, error) {
	opt, err := redis.ParseURL(url)
	if err != nil {
		return nil, err
	}
	rdb := redis.NewClient(opt)
	if err := rdb.Ping(ctx).Err(); err != nil {
		return nil, err
	}
	return &RedisSessions{rdb: rdb, ttl: 8 * time.Hour}, nil
}

// Close closes the Redis client.
func (s *RedisSessions) Close() error { return s.rdb.Close() }

// Backend implements Sessions.
func (s *RedisSessions) Backend() string { return "redis" }

func (s *RedisSessions) key(id string) string { return "mp:sess:" + id }

// Put implements Sessions.
func (s *RedisSessions) Put(ctx context.Context, id, value string) error {
	return s.rdb.Set(ctx, s.key(id), value, s.ttl).Err()
}

// Get implements Sessions.
func (s *RedisSessions) Get(ctx context.Context, id string) (string, bool, error) {
	v, err := s.rdb.Get(ctx, s.key(id)).Result()
	if errors.Is(err, redis.Nil) {
		return "", false, nil
	}
	if err != nil {
		return "", false, err
	}
	return v, true, nil
}

// Delete implements Sessions.
func (s *RedisSessions) Delete(ctx context.Context, id string) error {
	return s.rdb.Del(ctx, s.key(id)).Err()
}
