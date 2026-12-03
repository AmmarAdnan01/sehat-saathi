@extends('account.layout')
@section('content')<h1>{{ $title }}</h1><p>{{ $message }}</p><a href="{{ route('privacy') }}">Privacy information</a>@endsection